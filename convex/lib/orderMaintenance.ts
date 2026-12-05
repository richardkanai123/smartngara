import { v } from "convex/values";
import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel, Doc, Id } from "../_generated/dataModel";
import { internalMutation, mutation, query } from "../_generated/server";
import { requireRole } from "./authHelpers";
import { releaseOrderFromMachine } from "./machineOrder";
import { syncRackStatusAfterOrderChange } from "./orders";

type MaintenanceCtx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

async function listDeliveredOrdersWithoutInvoices(ctx: MaintenanceCtx) {
	const delivered = await ctx.db
		.query("orders")
		.withIndex("by_status", (q) => q.eq("status", "delivered"))
		.collect();

	const matches: Array<{ id: Id<"orders">; orderNumber: string }> = [];

	for (const order of delivered) {
		const invoices = await ctx.db
			.query("invoices")
			.withIndex("by_orderId", (q) => q.eq("orderId", order._id))
			.collect();
		if (invoices.length === 0) {
			matches.push({ id: order._id, orderNumber: order.orderNumber });
		}
	}

	return matches;
}

async function purgeOrderRecord(ctx: GenericMutationCtx<DataModel>, order: Doc<"orders">) {
	if (order.status !== "delivered") {
		throw new Error(`Refusing to delete order ${order.orderNumber}: status is ${order.status}`);
	}

	const invoices = await ctx.db
		.query("invoices")
		.withIndex("by_orderId", (q) => q.eq("orderId", order._id))
		.collect();
	if (invoices.length > 0) {
		throw new Error(`Refusing to delete order ${order.orderNumber}: invoice exists`);
	}

	const rackIds = new Set<Id<"racks">>();
	if (order.rackId) rackIds.add(order.rackId);

	if (order.machineId) {
		const refreshed = await ctx.db.get(order._id);
		if (refreshed) await releaseOrderFromMachine(ctx, refreshed);
	}

	const machines = await ctx.db.query("machines").collect();
	for (const machine of machines) {
		if (machine.currentOrderId === order._id) {
			await ctx.db.patch(machine._id, {
				currentOrderId: undefined,
				status: "idle",
			});
		}
	}

	const deliveries = await ctx.db
		.query("deliveries")
		.withIndex("by_orderId", (q) => q.eq("orderId", order._id))
		.collect();
	for (const delivery of deliveries) {
		await ctx.db.delete(delivery._id);
	}

	const transactions = await ctx.db
		.query("transactions")
		.withIndex("by_orderId", (q) => q.eq("orderId", order._id))
		.collect();
	for (const tx of transactions) {
		await ctx.db.delete(tx._id);
	}

	await ctx.db.delete(order._id);

	for (const rackId of rackIds) {
		await syncRackStatusAfterOrderChange(ctx, rackId);
	}
}

export const previewDeliveredOrdersWithoutInvoices = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, ["admin"]);
		const matches = await listDeliveredOrdersWithoutInvoices(ctx);
		return { count: matches.length, orders: matches };
	},
});

/** Admin UI entrypoint; requires an authenticated admin session. */
export const deleteDeliveredOrdersWithoutInvoices = mutation({
	args: {
		confirmPhrase: v.literal("DELETE_DELIVERED_WITHOUT_INVOICE"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin"]);
		if (args.confirmPhrase !== "DELETE_DELIVERED_WITHOUT_INVOICE") {
			throw new Error("Confirmation phrase mismatch");
		}

		const matches = await listDeliveredOrdersWithoutInvoices(ctx);
		const deleted: Array<{ id: Id<"orders">; orderNumber: string }> = [];

		for (const { id, orderNumber } of matches) {
			const order = await ctx.db.get(id);
			if (!order) continue;
			await purgeOrderRecord(ctx, order);
			deleted.push({ id, orderNumber });
		}

		return { count: deleted.length, deleted };
	},
});

/** Operator/maintenance entrypoint (Convex CLI / dashboard). Re-scans criteria at run time. */
export const runDeleteDeliveredOrdersWithoutInvoices = internalMutation({
	args: {
		confirmPhrase: v.literal("DELETE_DELIVERED_WITHOUT_INVOICE"),
	},
	handler: async (ctx, args) => {
		if (args.confirmPhrase !== "DELETE_DELIVERED_WITHOUT_INVOICE") {
			throw new Error("Confirmation phrase mismatch");
		}

		const matches = await listDeliveredOrdersWithoutInvoices(ctx);
		const deleted: Array<{ id: Id<"orders">; orderNumber: string }> = [];

		for (const { id, orderNumber } of matches) {
			const order = await ctx.db.get(id);
			if (!order) continue;
			await purgeOrderRecord(ctx, order);
			deleted.push({ id, orderNumber });
		}

		return { count: deleted.length, deleted };
	},
});