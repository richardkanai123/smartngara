import { query } from "../_generated/server";
import { getAuthUserOrNull, getRoleForUserId } from "./authHelpers";

const ONGOING_STATUSES = new Set(["pending", "processing"]);
const READY_STATUSES = new Set(["ready-for-pickup"]);

export const getOpsOverview = query({
	args: {},
	handler: async (ctx) => {
		const user = await getAuthUserOrNull(ctx);
		if (!user) return null;
		const role = await getRoleForUserId(ctx, user._id);
		if (role !== "admin") return null;

		const machines = await ctx.db.query("machines").collect();
		const orders = await ctx.db.query("orders").order("desc").take(200);
		const staff = await ctx.db.query("staff").collect();
		const couriers = await ctx.db.query("couriers").collect();
		const clients = await ctx.db.query("clients").collect();

		const ongoingOrders = orders
			.filter((o) => ONGOING_STATUSES.has(o.status))
			.slice(0, 8)
			.map((o) => ({
				id: o._id,
				orderNumber: o.orderNumber,
				status: o.status,
				updatedAt: o.updatedAt,
			}));

		const readyOrders = orders
			.filter((o) => READY_STATUSES.has(o.status))
			.slice(0, 8)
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

		return {
			generatedAt: Date.now(),
			clientsCount: clients.length,
			machines: machines.map((m) => ({
				id: m._id,
				title: m.title,
				status: m.status,
				currentOrderId: m.currentOrderId,
			})),
			machineCounts: {
				idle: machines.filter((m) => m.status === "idle").length,
				working: machines.filter((m) => m.status === "working").length,
				unavailable: machines.filter((m) => m.status === "unavailable").length,
			},
			orderCounts,
			ongoingOrders,
			readyOrders,
			staff: staff.map((s) => ({
				id: s._id,
				name: s.name,
				status: s.status,
				phone: s.phone,
			})),
			staffOnDuty: staff.filter((s) => s.status === "on-duty").length,
			couriers: couriers.map((c) => ({
				id: c._id,
				name: c.name,
				status: c.status,
				vehicle: c.vehicle,
			})),
			couriersActive: couriers.filter(
				(c) => c.status === "in-transit" || c.status === "on-delivery",
			).length,
		};
	},
});
