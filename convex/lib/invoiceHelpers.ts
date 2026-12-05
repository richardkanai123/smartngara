import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel, Doc, Id } from "../_generated/dataModel";
import {
	logisticsKindNeedsPickup,
	logisticsKindNeedsReturnDelivery,
} from "./deliveryHelpers";
import { requireOnDutyStaffForUser } from "./shiftHelpers";
import type { AppRole } from "./authHelpers";

const INVOICE_NUMBER_COUNTER_KEY = "invoice";

const ACTIVE_INVOICE_STATUSES = new Set<Doc<"invoices">["status"]>([
	"pending",
	"partial",
	"paid",
]);

export async function allocateInvoiceNumber(
	ctx: GenericMutationCtx<DataModel>,
): Promise<string> {
	const now = Date.now();
	const existing = await ctx.db
		.query("counters")
		.withIndex("by_key", (q) => q.eq("key", INVOICE_NUMBER_COUNTER_KEY))
		.first();

	let seq: number;
	if (existing) {
		seq = existing.seq + 1;
		await ctx.db.patch(existing._id, { seq, updatedAt: now });
	} else {
		seq = 1;
		await ctx.db.insert("counters", {
			key: INVOICE_NUMBER_COUNTER_KEY,
			seq,
			updatedAt: now,
		});
	}

	return `INV-${String(seq).padStart(6, "0")}`;
}

export async function getActiveInvoiceForOrder(
	ctx: GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>,
	orderId: Id<"orders">,
): Promise<Doc<"invoices"> | null> {
	const invoices = await ctx.db
		.query("invoices")
		.withIndex("by_orderId", (q) => q.eq("orderId", orderId))
		.collect();

	return (
		invoices.find((invoice) => ACTIVE_INVOICE_STATUSES.has(invoice.status)) ??
		null
	);
}

export async function requireIssuedInvoiceForOrder(
	ctx: GenericMutationCtx<DataModel>,
	orderId: Id<"orders">,
): Promise<Doc<"invoices">> {
	const invoice = await getActiveInvoiceForOrder(ctx, orderId);
	if (!invoice) {
		throw new Error(
			"Issue an invoice with charges before marking this order ready",
		);
	}
	return invoice;
}

export const INVOICE_MUST_BE_PAID_FOR_HANDOFF_ERROR =
	"Invoice must be paid in full before customer handoff.";

export async function assertInvoicePaidForHandoff(
	ctx: GenericMutationCtx<DataModel>,
	orderId: Id<"orders">,
): Promise<void> {
	const invoice = await getActiveInvoiceForOrder(ctx, orderId);
	if (!invoice) {
		throw new Error(
			"Issue an invoice with charges before completing customer handoff.",
		);
	}
	if (invoice.status !== "paid" || invoice.amountDue > 0) {
		throw new Error(INVOICE_MUST_BE_PAID_FOR_HANDOFF_ERROR);
	}
}

export function assertNonNegativeFee(label: string, value: number) {
	if (!Number.isFinite(value) || value < 0) {
		throw new Error(`${label} must be zero or greater`);
	}
}

export function normalizeLogisticsFees(
	order: Pick<Doc<"orders">, "requiresLogistics">,
	delivery: Doc<"deliveries"> | null,
	rawPickupFee: number,
	rawDeliveryFee: number,
): { pickupFee: number; deliveryFee: number } {
	if (!order.requiresLogistics || !delivery) {
		if (rawPickupFee !== 0 || rawDeliveryFee !== 0) {
			throw new Error("Shop pickup orders cannot include logistics fees");
		}
		return { pickupFee: 0, deliveryFee: 0 };
	}

	let pickupFee = 0;
	let deliveryFee = 0;

	if (logisticsKindNeedsPickup(delivery.kind)) {
		pickupFee = rawPickupFee;
	} else if (rawPickupFee !== 0) {
		throw new Error("This logistics type does not include a pickup fee");
	}

	if (logisticsKindNeedsReturnDelivery(delivery.kind)) {
		deliveryFee = rawDeliveryFee;
	} else if (rawDeliveryFee !== 0) {
		throw new Error("This logistics type does not include a delivery fee");
	}

	return { pickupFee, deliveryFee };
}

export function computeInvoiceAmounts(args: {
	lineItems: { lineTotal: number }[];
	processingFee: number;
	ironingFee: number;
	pickupFee: number;
	deliveryFee: number;
}) {
	const itemsSubtotal = args.lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
	const totalAmount =
		itemsSubtotal +
		args.processingFee +
		args.ironingFee +
		args.pickupFee +
		args.deliveryFee;

	return { itemsSubtotal, totalAmount };
}

export const ZERO_TOTAL_WITH_LINE_ITEMS_ERROR =
	"Invoice total cannot be zero when the order has line items. Enter unit prices or fees.";

export function assertInvoiceTotalAllowsLineItems(
	lineItemCount: number,
	totalAmount: number,
): void {
	if (lineItemCount > 0 && totalAmount === 0) {
		throw new Error(ZERO_TOTAL_WITH_LINE_ITEMS_ERROR);
	}
}

export async function sumConfirmedPaymentsForInvoice(
	ctx: GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>,
	invoiceId: Id<"invoices">,
): Promise<number> {
	const transactions = await ctx.db
		.query("transactions")
		.withIndex("by_invoiceId", (q) => q.eq("invoiceId", invoiceId))
		.collect();

	return transactions
		.filter((row) => row.status === "confirmed")
		.reduce((sum, row) => sum + row.amount, 0);
}

export function deriveInvoiceStatusFromDue(
	totalAmount: number,
	amountDue: number,
): Doc<"invoices">["status"] {
	if (amountDue <= 0) return "paid";
	if (amountDue < totalAmount) return "partial";
	return "pending";
}

export async function resolveInvoiceActorStaffId(
	ctx: GenericMutationCtx<DataModel>,
	user: { _id: string },
	role: AppRole,
	fallbackStaffId: Id<"staff">,
): Promise<Id<"staff">> {
	if (role === "staff") {
		const staff = await requireOnDutyStaffForUser(ctx, user._id);
		return staff._id;
	}
	return fallbackStaffId;
}