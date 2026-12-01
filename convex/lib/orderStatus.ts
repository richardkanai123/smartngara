import type { GenericQueryCtx } from "convex/server";
import type { DataModel, Doc } from "../_generated/dataModel";

export const ORDER_STATUSES = [
	"pending",
	"processing",
	"ready-for-pickup",
	"in-transit",
	"on-delivery",
	"delivered",
	"cancelled",
] as const satisfies readonly Doc<"orders">["status"][];

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ACTIVE_ORDER_STATUSES = new Set<OrderStatus>([
	"pending",
	"processing",
	"ready-for-pickup",
	"in-transit",
	"on-delivery",
]);

export type OrderStatusCounts = Record<OrderStatus, number>;

export function emptyOrderStatusCounts(): OrderStatusCounts {
	return {
		pending: 0,
		processing: 0,
		"ready-for-pickup": 0,
		"in-transit": 0,
		"on-delivery": 0,
		delivered: 0,
		cancelled: 0,
	};
}

export function tallyOrderStatuses(
	orders: readonly { status: OrderStatus }[],
): OrderStatusCounts {
	const counts = emptyOrderStatusCounts();
	for (const order of orders) {
		counts[order.status] += 1;
	}
	return counts;
}

export async function countAllOrdersByStatus(
	ctx: GenericQueryCtx<DataModel>,
): Promise<OrderStatusCounts> {
	const counts = emptyOrderStatusCounts();
	await Promise.all(
		ORDER_STATUSES.map(async (status) => {
			const rows = await ctx.db
				.query("orders")
				.withIndex("by_status", (q) => q.eq("status", status))
				.collect();
			counts[status] = rows.length;
		}),
	);
	return counts;
}

export function activeOrderTotal(counts: OrderStatusCounts): number {
	let total = 0;
	for (const status of ACTIVE_ORDER_STATUSES) {
		total += counts[status];
	}
	return total;
}

export function orderStatusTotal(counts: OrderStatusCounts): number {
	let total = 0;
	for (const status of ORDER_STATUSES) {
		total += counts[status];
	}
	return total;
}
