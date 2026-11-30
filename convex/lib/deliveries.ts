import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { requireRole } from "./authHelpers";

const DISPATCHABLE_COURIER_STATUSES = new Set([
	"available",
	"in-transit",
	"on-delivery",
]);

export const listCouriersForDispatch = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, ["admin", "staff"]);

		const couriers = await ctx.db.query("couriers").collect();
		return couriers
			.filter(
				(courier) =>
					Boolean(courier.onboardingCompletedAt) &&
					DISPATCHABLE_COURIER_STATUSES.has(courier.status),
			)
			.map((courier) => ({
				id: courier._id,
				name: courier.name,
				phone: courier.phone,
				status: courier.status,
				vehicle: courier.vehicle,
			}))
			.sort((a, b) => a.name.localeCompare(b.name));
	},
});

export const assignCourierToOrder = mutation({
	args: {
		orderId: v.id("orders"),
		leg: v.union(v.literal("pickup"), v.literal("delivery")),
		courierId: v.id("couriers"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const order = await ctx.db.get(args.orderId);
		if (!order) throw new Error("Order not found");
		if (order.status === "cancelled" || order.status === "delivered") {
			throw new Error("Cannot assign a courier to a closed order");
		}
		if (!order.requiresLogistics) {
			throw new Error("This order does not require logistics");
		}

		const courier = await ctx.db.get(args.courierId);
		if (!courier) throw new Error("Courier not found");
		if (!courier.onboardingCompletedAt) {
			throw new Error("Courier onboarding is incomplete");
		}
		if (courier.status === "off-duty") {
			throw new Error("Courier is off duty");
		}

		const now = Date.now();
		let deliveryId = order.deliveryId;

		if (!deliveryId) {
			deliveryId = await ctx.db.insert("deliveries", {
				orderId: args.orderId,
				kind: "round-trip",
				status: "pending",
				pickupCourierId: args.leg === "pickup" ? args.courierId : undefined,
				deliveryCourierId: args.leg === "delivery" ? args.courierId : undefined,
				createdAt: now,
				updatedAt: now,
			});
			await ctx.db.patch(args.orderId, {
				deliveryId,
				updatedAt: now,
				status:
					args.leg === "pickup" && order.status === "pending"
						? "in-transit"
						: order.status,
			});
		} else {
			const delivery = await ctx.db.get(deliveryId);
			if (!delivery) throw new Error("Delivery record not found");

			const patch: {
				updatedAt: number;
				pickupCourierId?: Id<"couriers">;
				deliveryCourierId?: Id<"couriers">;
			} = { updatedAt: now };

			if (args.leg === "pickup") {
				patch.pickupCourierId = args.courierId;
			} else {
				patch.deliveryCourierId = args.courierId;
			}

			await ctx.db.patch(deliveryId, patch);

			if (args.leg === "delivery" && order.status === "ready-for-pickup") {
				await ctx.db.patch(args.orderId, {
					status: "on-delivery",
					updatedAt: now,
				});
			}
		}

		return { deliveryId, leg: args.leg, courierId: args.courierId };
	},
});

export const clearCourierFromOrder = mutation({
	args: {
		orderId: v.id("orders"),
		leg: v.union(v.literal("pickup"), v.literal("delivery")),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const order = await ctx.db.get(args.orderId);
		if (!order) throw new Error("Order not found");
		if (!order.deliveryId) {
			return { cleared: false as const };
		}

		const delivery = await ctx.db.get(order.deliveryId);
		if (!delivery) throw new Error("Delivery record not found");

		const now = Date.now();
		await ctx.db.patch(order.deliveryId, {
			updatedAt: now,
			...(args.leg === "pickup"
				? { pickupCourierId: undefined }
				: { deliveryCourierId: undefined }),
		});

		return { cleared: true as const, leg: args.leg };
	},
});