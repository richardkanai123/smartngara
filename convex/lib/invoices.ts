import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireRole } from "./authHelpers";
import { requireOnDutyStaffForUser } from "./shiftHelpers";
import {
	allocateInvoiceNumber,
	assertInvoiceTotalAllowsLineItems,
	assertNonNegativeFee,
	computeInvoiceAmounts,
	deriveInvoiceStatusFromDue,
	getActiveInvoiceForOrder,
	normalizeLogisticsFees,
	resolveInvoiceActorStaffId,
	sumConfirmedPaymentsForInvoice,
} from "./invoiceHelpers";

const lineItemEdit = v.object({
	unitPrice: v.number(),
	notes: v.optional(v.string()),
});

const paymentMethodValidator = v.union(v.literal("cash"), v.literal("mpesa"));

const INVOICE_LIST_LIMIT = 100;

const ISSUEABLE_ORDER_STATUSES = new Set([
	"pending",
	"processing",
	"in-transit",
]);

export const getInvoiceDetailForAdmin = query({
	args: { invoiceId: v.id("invoices") },
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const invoice = await ctx.db.get(args.invoiceId);
		if (!invoice) return null;

		const [client, order, issuedBy, delivery] = await Promise.all([
			ctx.db.get(invoice.clientId),
			ctx.db.get(invoice.orderId),
			ctx.db.get(invoice.issuedByStaffId),
			invoice.deliveryId ? ctx.db.get(invoice.deliveryId) : null,
		]);

		if (!order) return null;

		const paymentRows = await ctx.db
			.query("transactions")
			.withIndex("by_invoiceId", (q) => q.eq("invoiceId", invoice._id))
			.collect();

		const payments = await Promise.all(
			paymentRows
				.sort((a, b) => b.recordedAt - a.recordedAt)
				.map(async (payment) => {
					const recordedBy = await ctx.db.get(payment.recordedByStaffId);
					return {
						id: payment._id,
						amount: payment.amount,
						paymentMethod: payment.paymentMethod,
						status: payment.status,
						referenceId: payment.referenceId ?? null,
						notes: payment.notes ?? null,
						recordedAt: payment.recordedAt,
						recordedByName: recordedBy?.name ?? "Staff",
					};
				}),
		);

		const amountPaid = await sumConfirmedPaymentsForInvoice(ctx, invoice._id);

		return {
			id: invoice._id,
			invoiceNumber: invoice.invoiceNumber,
			status: invoice.status,
			notes: invoice.notes ?? null,
			amountPaid,
			lineItems: invoice.lineItems,
			processingFee: invoice.processingFee,
			ironingFee: invoice.ironingFee,
			pickupFee: invoice.pickupFee,
			deliveryFee: invoice.deliveryFee,
			itemsSubtotal: invoice.itemsSubtotal,
			totalAmount: invoice.totalAmount,
			amountDue: invoice.amountDue,
			createdAt: invoice.createdAt,
			updatedAt: invoice.updatedAt,
			paidAt: invoice.paidAt ?? null,
			cancelledAt: invoice.cancelledAt ?? null,
			client: client
				? {
					id: client._id,
					name: client.name,
					phone: client.phone ?? null,
					email: client.email ?? null,
					isWalkIn: client.isWalkIn,
				}
				: null,
			order: {
				id: order._id,
				orderNumber: order.orderNumber,
				status: order.status,
				requiresLogistics: order.requiresLogistics,
				ironing: order.ironing,
			},
			delivery: delivery
				? {
					kind: delivery.kind,
					pickupAddress: delivery.pickupAddress ?? null,
					deliveryAddress: delivery.deliveryAddress ?? null,
				}
				: null,
			issuedBy: issuedBy
				? {
					id: issuedBy._id,
					name: issuedBy.name,
				}
				: null,
			payments,
		};
	},
});

export const cancelInvoiceForAdmin = mutation({
	args: {
		invoiceId: v.id("invoices"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const invoice = await ctx.db.get(args.invoiceId);
		if (!invoice) throw new Error("Invoice not found");
		if (invoice.status === "cancelled") {
			throw new Error("Invoice is already cancelled");
		}
		if (invoice.status === "paid") {
			throw new Error("Paid invoices cannot be cancelled");
		}

		const confirmedPaid = await sumConfirmedPaymentsForInvoice(ctx, args.invoiceId);
		if (confirmedPaid > 0) {
			throw new Error("Cannot cancel an invoice with recorded payments");
		}

		const now = Date.now();
		await ctx.db.patch(args.invoiceId, {
			status: "cancelled",
			cancelledAt: now,
			updatedAt: now,
		});

		return { invoiceId: args.invoiceId, status: "cancelled" as const };
	},
});

export const updateInvoiceForAdmin = mutation({
	args: {
		invoiceId: v.id("invoices"),
		lineItems: v.array(lineItemEdit),
		processingFee: v.number(),
		ironingFee: v.number(),
		pickupFee: v.number(),
		deliveryFee: v.number(),
		notes: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const invoice = await ctx.db.get(args.invoiceId);
		if (!invoice) throw new Error("Invoice not found");
		if (invoice.status === "cancelled" || invoice.status === "paid") {
			throw new Error("This invoice cannot be edited");
		}

		if (args.lineItems.length !== invoice.lineItems.length) {
			throw new Error("Line item count does not match the invoice");
		}

		const order = await ctx.db.get(invoice.orderId);
		if (!order) throw new Error("Order not found");

		assertNonNegativeFee("Processing fee", args.processingFee);
		assertNonNegativeFee("Ironing fee", args.ironingFee);
		assertNonNegativeFee("Pickup fee", args.pickupFee);
		assertNonNegativeFee("Delivery fee", args.deliveryFee);

		if (!order.ironing && args.ironingFee !== 0) {
			throw new Error("Ironing fee is not applicable for this order");
		}

		const delivery = invoice.deliveryId
			? await ctx.db.get(invoice.deliveryId)
			: null;

		const { pickupFee, deliveryFee } = normalizeLogisticsFees(
			order,
			delivery,
			args.pickupFee,
			args.deliveryFee,
		);

		const lineItems = invoice.lineItems.map((item, index) => {
			const edit = args.lineItems[index]!;
			const unitPrice = edit.unitPrice;
			assertNonNegativeFee(`Unit price for ${item.name}`, unitPrice);
			const quantity = Math.floor(item.quantity);
			return {
				name: item.name,
				quantity,
				unitPrice,
				lineTotal: quantity * unitPrice,
				notes: edit.notes?.trim() || undefined,
			};
		});

		const ironingFee = order.ironing ? args.ironingFee : 0;
		const { itemsSubtotal, totalAmount } = computeInvoiceAmounts({
			lineItems,
			processingFee: args.processingFee,
			ironingFee,
			pickupFee,
			deliveryFee,
		});

		const confirmedPaid = await sumConfirmedPaymentsForInvoice(ctx, args.invoiceId);
		const amountDue = totalAmount - confirmedPaid;
		if (amountDue < 0) {
			throw new Error("New total is less than payments already recorded");
		}

		const status = deriveInvoiceStatusFromDue(totalAmount, amountDue);
		const now = Date.now();

		await ctx.db.patch(args.invoiceId, {
			lineItems,
			processingFee: args.processingFee,
			ironingFee,
			pickupFee,
			deliveryFee,
			itemsSubtotal,
			totalAmount,
			amountDue,
			status,
			notes: args.notes?.trim() || undefined,
			paidAt: status === "paid" ? invoice.paidAt ?? now : undefined,
			updatedAt: now,
		});

		const updatedOrderItems = order.items.map((item, index) => {
			const priced = lineItems[index];
			return priced ? { ...item, unitPrice: priced.unitPrice } : item;
		});

		await ctx.db.patch(invoice.orderId, {
			items: updatedOrderItems,
			orderFee: args.processingFee,
			ironingFee,
			updatedAt: now,
		});

		if (invoice.deliveryId) {
			await ctx.db.patch(invoice.deliveryId, {
				pickupFee,
				deliveryFee,
				updatedAt: now,
			});
		}

		return {
			invoiceId: args.invoiceId,
			totalAmount,
			amountDue,
			status,
		};
	},
});

export const recordInvoicePayment = mutation({
	args: {
		invoiceId: v.id("invoices"),
		amount: v.number(),
		paymentMethod: paymentMethodValidator,
		referenceId: v.optional(v.string()),
		notes: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const { user, role } = await requireRole(ctx, ["admin", "staff"]);

		const invoice = await ctx.db.get(args.invoiceId);
		if (!invoice) throw new Error("Invoice not found");
		if (invoice.status === "cancelled") {
			throw new Error("Cannot record payment on a cancelled invoice");
		}
		if (invoice.amountDue <= 0) {
			throw new Error("Invoice has no balance due");
		}

		assertNonNegativeFee("Payment amount", args.amount);
		if (args.amount <= 0) {
			throw new Error("Payment amount must be greater than zero");
		}
		if (args.amount > invoice.amountDue) {
			throw new Error("Payment exceeds amount due");
		}

		if (args.paymentMethod === "mpesa" && !args.referenceId?.trim()) {
			throw new Error("M-Pesa payments need a reference code");
		}

		const recordedByStaffId = await resolveInvoiceActorStaffId(
			ctx,
			user,
			role,
			invoice.issuedByStaffId,
		);

		const now = Date.now();
		const transactionId = await ctx.db.insert("transactions", {
			invoiceId: args.invoiceId,
			orderId: invoice.orderId,
			amount: args.amount,
			paymentMethod: args.paymentMethod,
			referenceId: args.referenceId?.trim() || undefined,
			status: "confirmed",
			recordedByStaffId,
			recordedAt: now,
			notes: args.notes?.trim() || undefined,
			createdAt: now,
			updatedAt: now,
		});

		const amountDue = invoice.amountDue - args.amount;
		const status = deriveInvoiceStatusFromDue(invoice.totalAmount, amountDue);

		await ctx.db.patch(args.invoiceId, {
			amountDue,
			status,
			paidAt: status === "paid" ? now : invoice.paidAt,
			updatedAt: now,
		});

		return {
			transactionId,
			amountDue,
			status,
		};
	},
});

export const updateInvoicePaymentStatus = mutation({
	args: {
		paymentId: v.id("transactions"),
		status: v.union(v.literal("confirmed"), v.literal("rejected")),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const payment = await ctx.db.get(args.paymentId);
		if (!payment) throw new Error("Payment not found");
		if (payment.status !== "pending") {
			throw new Error("Only pending payments can be updated");
		}

		const invoice = await ctx.db.get(payment.invoiceId);
		if (!invoice) throw new Error("Invoice not found");
		if (invoice.status === "cancelled") {
			throw new Error("Invoice is cancelled");
		}

		const now = Date.now();
		await ctx.db.patch(args.paymentId, {
			status: args.status,
			updatedAt: now,
		});

		if (args.status === "rejected") {
			return { paymentId: args.paymentId, status: args.status };
		}

		if (payment.amount > invoice.amountDue) {
			throw new Error("Payment exceeds amount due");
		}

		const amountDue = invoice.amountDue - payment.amount;
		const status = deriveInvoiceStatusFromDue(invoice.totalAmount, amountDue);

		await ctx.db.patch(invoice._id, {
			amountDue,
			status,
			paidAt: status === "paid" ? now : invoice.paidAt,
			updatedAt: now,
		});

		return { paymentId: args.paymentId, status: args.status, amountDue };
	},
});

export const getInvoiceForOrder = query({
	args: { orderId: v.id("orders") },
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const invoice = await getActiveInvoiceForOrder(ctx, args.orderId);
		if (!invoice) return null;

		const issuedBy = await ctx.db.get(invoice.issuedByStaffId);

		return {
			id: invoice._id,
			invoiceNumber: invoice.invoiceNumber,
			status: invoice.status,
			lineItems: invoice.lineItems,
			processingFee: invoice.processingFee,
			ironingFee: invoice.ironingFee,
			pickupFee: invoice.pickupFee,
			deliveryFee: invoice.deliveryFee,
			itemsSubtotal: invoice.itemsSubtotal,
			totalAmount: invoice.totalAmount,
			amountDue: invoice.amountDue,
			issuedByName: issuedBy?.name ?? "Staff",
			createdAt: invoice.createdAt,
			paidAt: invoice.paidAt ?? null,
		};
	},
});

export const issueInvoiceForOrder = mutation({
	args: {
		orderId: v.id("orders"),
		unitPrices: v.array(v.number()),
		processingFee: v.number(),
		ironingFee: v.number(),
		pickupFee: v.number(),
		deliveryFee: v.number(),
	},
	handler: async (ctx, args) => {
		const { user, role } = await requireRole(ctx, ["admin", "staff"]);

		const order = await ctx.db.get(args.orderId);
		if (!order) throw new Error("Order not found");
		if (order.status === "cancelled" || order.status === "delivered") {
			throw new Error("Cannot invoice a closed order");
		}
		if (!ISSUEABLE_ORDER_STATUSES.has(order.status)) {
			throw new Error("Invoice can only be issued before marking the order ready");
		}

		const existing = await getActiveInvoiceForOrder(ctx, args.orderId);
		if (existing) {
			throw new Error("This order already has an active invoice");
		}

		if (args.unitPrices.length !== order.items.length) {
			throw new Error("Enter a unit price for each line item");
		}

		assertNonNegativeFee("Processing fee", args.processingFee);
		assertNonNegativeFee("Ironing fee", args.ironingFee);
		assertNonNegativeFee("Pickup fee", args.pickupFee);
		assertNonNegativeFee("Delivery fee", args.deliveryFee);

		if (!order.ironing && args.ironingFee !== 0) {
			throw new Error("Ironing fee is not applicable for this order");
		}

		const delivery = order.deliveryId
			? await ctx.db.get(order.deliveryId)
			: null;

		const { pickupFee, deliveryFee } = normalizeLogisticsFees(
			order,
			delivery,
			args.pickupFee,
			args.deliveryFee,
		);

		const lineItems = order.items.map((item, index) => {
			const unitPrice = args.unitPrices[index]!;
			assertNonNegativeFee(`Unit price for ${item.name}`, unitPrice);
			const quantity = Math.floor(item.quantity);
			const lineTotal = quantity * unitPrice;
			return {
				name: item.name,
				quantity,
				unitPrice,
				lineTotal,
				notes: item.notes,
			};
		});

		const ironingFee = order.ironing ? args.ironingFee : 0;
		const { itemsSubtotal, totalAmount } = computeInvoiceAmounts({
			lineItems,
			processingFee: args.processingFee,
			ironingFee,
			pickupFee,
			deliveryFee,
		});

		assertInvoiceTotalAllowsLineItems(lineItems.length, totalAmount);

		let issuedByStaffId = order.handledByStaffId;
		if (role === "staff") {
			const staff = await requireOnDutyStaffForUser(ctx, user._id);
			issuedByStaffId = staff._id;
		}

		const now = Date.now();
		const invoiceNumber = await allocateInvoiceNumber(ctx);

		const invoiceId = await ctx.db.insert("invoices", {
			orderId: args.orderId,
			clientId: order.clientId,
			deliveryId: order.deliveryId,
			lineItems,
			processingFee: args.processingFee,
			ironingFee,
			pickupFee,
			deliveryFee,
			itemsSubtotal,
			totalAmount,
			amountDue: totalAmount,
			status: "pending",
			invoiceNumber,
			issuedByStaffId,
			createdAt: now,
			updatedAt: now,
		});

		const updatedItems = order.items.map((item, index) => ({
			...item,
			unitPrice: lineItems[index]!.unitPrice,
		}));

		await ctx.db.patch(args.orderId, {
			items: updatedItems,
			orderFee: args.processingFee,
			ironingFee: ironingFee,
			updatedAt: now,
		});

		if (order.deliveryId) {
			await ctx.db.patch(order.deliveryId, {
				pickupFee,
				deliveryFee,
				updatedAt: now,
			});
		}

		return {
			invoiceId,
			invoiceNumber,
			totalAmount,
			status: "pending" as const,
		};
	},
});

export const listInvoicesForAdmin = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, "admin");

		const invoices = await ctx.db.query("invoices").order("desc").take(INVOICE_LIST_LIMIT);

		const rows = await Promise.all(
			invoices.map(async (invoice) => {
				const client = await ctx.db.get(invoice.clientId);
				return {
					id: invoice._id,
					invoiceNumber: invoice.invoiceNumber,
					status: invoice.status,
					totalAmount: invoice.totalAmount,
					amountDue: invoice.amountDue,
					clientName: client?.name ?? "Unknown client",
					createdAt: invoice.createdAt,
					paidAt: invoice.paidAt ?? null,
				};
			}),
		);

		const counts = {
			pending: 0,
			partial: 0,
			paid: 0,
			cancelled: 0,
		} as Record<(typeof rows)[0]["status"], number>;

		for (const row of rows) {
			counts[row.status] += 1;
		}

		const outstanding = rows
			.filter((row) => row.status === "pending" || row.status === "partial")
			.reduce((sum, row) => sum + row.amountDue, 0);

		return {
			invoices: rows,
			counts,
			shown: rows.length,
			outstanding,
		};
	},
});