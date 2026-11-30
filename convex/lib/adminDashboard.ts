import { query } from "../_generated/server";
import { getAuthUserOrNull, getRoleForUserId } from "./authHelpers";

const DAY_MS = 24 * 60 * 60 * 1000;
const TREND_WINDOW_MS = 8 * DAY_MS;
const RECENT_ACTIVITY_LIMIT = 6;

export const getOpsOverview = query({
	args: {},
	handler: async (ctx) => {
		const user = await getAuthUserOrNull(ctx);
		if (!user) return null;
		const role = await getRoleForUserId(ctx, user._id);
		if (role !== "admin") return null;

		const now = Date.now();
		const machines = await ctx.db.query("machines").collect();
		const orders = await ctx.db.query("orders").order("desc").take(200);
		const staff = await ctx.db.query("staff").collect();
		const couriers = await ctx.db.query("couriers").collect();

		const trendOrders = await ctx.db
			.query("orders")
			.withIndex("by_createdAt", (q) => q.gte("createdAt", now - TREND_WINDOW_MS))
			.take(5000);

		const recentActivity = [...orders]
			.sort((a, b) => b.updatedAt - a.updatedAt)
			.slice(0, RECENT_ACTIVITY_LIMIT)
			.map((o) => ({
				id: o._id,
				orderNumber: o.orderNumber,
				status: o.status,
				updatedAt: o.updatedAt,
			}));

		const orderCounts = {
			pending: 0,
			processing: 0,
			readyForPickup: 0,
			inTransit: 0,
			onDelivery: 0,
			delivered: 0,
			cancelled: 0,
		};

		for (const o of orders) {
			switch (o.status) {
				case "pending":
					orderCounts.pending += 1;
					break;
				case "processing":
					orderCounts.processing += 1;
					break;
				case "ready-for-pickup":
					orderCounts.readyForPickup += 1;
					break;
				case "in-transit":
					orderCounts.inTransit += 1;
					break;
				case "on-delivery":
					orderCounts.onDelivery += 1;
					break;
				case "delivered":
					orderCounts.delivered += 1;
					break;
				case "cancelled":
					orderCounts.cancelled += 1;
					break;
			}
		}

		const machineRows = await Promise.all(
			machines.map(async (m) => {
				const currentOrder = m.currentOrderId
					? await ctx.db.get(m.currentOrderId)
					: null;
				return {
					id: m._id,
					title: m.title,
					description: m.description,
					status: m.status,
					currentOrderId: m.currentOrderId ?? null,
					currentOrderNumber: currentOrder?.orderNumber ?? null,
					updatedAt: m._creationTime,
				};
			}),
		);

		return {
			generatedAt: now,
			machines: machineRows,
			machineCounts: {
				idle: machines.filter((m) => m.status === "idle").length,
				working: machines.filter((m) => m.status === "working").length,
				unavailable: machines.filter((m) => m.status === "unavailable").length,
			},
			orderCounts,
			orderCreatedTimes: trendOrders.map((o) => o.createdAt),
			recentActivity,
			staff: staff.map((s) => ({
				id: s._id,
				name: s.name,
				status: s.status,
			})),
			couriers: couriers.map((c) => ({
				id: c._id,
				name: c.name,
				status: c.status,
				vehicle: c.vehicle,
			})),
		};
	},
});
