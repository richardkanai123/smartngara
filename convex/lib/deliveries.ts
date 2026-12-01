import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { requireRole } from "./authHelpers";
import {
	assertRackAcceptsOrder,
	syncRackStatusAfterOrderChange,
} from "./orders";
import {
	assertDispatchableCourier,
	DISPATCHABLE_COURIER_STATUSES,
	insertDeliveryForOrder,
	logisticsKindNeedsPickup,
	logisticsKindNeedsReturnDelivery,
	releaseCourierIfIdle,
	setCourierRouteStatus,
} from "./deliveryHelpers";
import { releaseOrderFromMachine } from "./machineOrder";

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

		await assertDispatchableCourier(ctx, args.courierId);

		const now = Date.now();
		let deliveryId = order.deliveryId;

		if (!deliveryId) {
			if (args.leg === "delivery") {
				throw new Error(
					"Delivery record missing. Set logistics when creating the order.",
				);
			}
			deliveryId = await insertDeliveryForOrder(ctx, {
				orderId: args.orderId,
				kind: "round-trip",
				pickupCourierId: args.courierId,
			});
			await ctx.db.patch(args.orderId, {
				deliveryId,
				updatedAt: now,
				status:
					args.leg === "pickup" && order.status === "pending"
						? "in-transit"
						: order.status,
			});
			await setCourierRouteStatus(ctx, args.courierId, "pickup");
		} else {
			const delivery = await ctx.db.get(deliveryId);
			if (!delivery) throw new Error("Delivery record not found");

			if (args.leg === "pickup") {
				if (!logisticsKindNeedsPickup(delivery.kind)) {
					throw new Error("This order does not include a pickup leg");
				}
				if (order.deliveryId && delivery.pickupCourierId) {
					// allow reassign
				}
			}

			if (args.leg === "delivery") {
				if (!logisticsKindNeedsReturnDelivery(delivery.kind)) {
					throw new Error("This order does not include a return delivery leg");
				}
				if (order.status !== "ready-for-pickup") {
					throw new Error("Order must be ready for pickup before delivery dispatch");
				}
			}

			const patch: {
				updatedAt: number;
				pickupCourierId?: Id<"couriers">;
				deliveryCourierId?: Id<"couriers">;
				status?: typeof delivery.status;
			} = { updatedAt: now };

			if (args.leg === "pickup") {
				patch.pickupCourierId = args.courierId;
				if (delivery.status === "pending") {
					patch.status = "picking-up";
				}
			} else {
				patch.deliveryCourierId = args.courierId;
				patch.status = "delivering";
			}

			await ctx.db.patch(deliveryId, patch);
			await setCourierRouteStatus(ctx, args.courierId, args.leg);

			if (args.leg === "pickup" && order.status === "pending") {
				await ctx.db.patch(args.orderId, {
					status: "in-transit",
					updatedAt: now,
				});
			}

			if (args.leg === "delivery") {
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
		const previousCourierId =
			args.leg === "pickup"
				? delivery.pickupCourierId
				: delivery.deliveryCourierId;

		await ctx.db.patch(order.deliveryId, {
			updatedAt: now,
			...(args.leg === "pickup"
				? { pickupCourierId: undefined }
				: { deliveryCourierId: undefined }),
		});

		if (previousCourierId) {
			await releaseCourierIfIdle(ctx, previousCourierId);
		}

		return { cleared: true as const, leg: args.leg };
	},
});

export const markPickupArrivedAtShop = mutation({
	args: { orderId: v.id("orders") },
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const order = await ctx.db.get(args.orderId);
		if (!order) throw new Error("Order not found");
		if (!order.deliveryId) throw new Error("No delivery on this order");
		if (order.status !== "in-transit") {
			throw new Error("Order must be in transit");
		}

		const delivery = await ctx.db.get(order.deliveryId);
		if (!delivery) throw new Error("Delivery record not found");
		if (!logisticsKindNeedsPickup(delivery.kind)) {
			throw new Error("This order has no pickup leg");
		}

		const now = Date.now();
		await ctx.db.patch(order.deliveryId, {
			status: "at-shop",
			updatedAt: now,
		});
		await ctx.db.patch(args.orderId, {
			status: "processing",
			updatedAt: now,
		});

		if (delivery.pickupCourierId) {
			await releaseCourierIfIdle(ctx, delivery.pickupCourierId);
		}

		return { orderId: args.orderId, status: "processing" as const };
	},
});

export const markOrderReadyForPickup = mutation({
	args: {
		orderId: v.id("orders"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		let order = await ctx.db.get(args.orderId);
		if (!order) throw new Error("Order not found");
		if (order.status !== "processing") {
			throw new Error("Order must be processing");
		}

		const now = Date.now();

		if (order.machineId) {
			await releaseOrderFromMachine(ctx, order);
			order = await ctx.db.get(args.orderId);
			if (!order) throw new Error("Order not found");
		}

		const previousRackId = order.rackId;

		await ctx.db.patch(args.orderId, {
			status: "ready-for-pickup",
			rackId: undefined,
			updatedAt: now,
		});

		if (previousRackId) {
			await syncRackStatusAfterOrderChange(ctx, previousRackId);
		}

		const deliveryRecord = order.deliveryId
			? await ctx.db.get(order.deliveryId)
			: null;

		if (
			deliveryRecord &&
			logisticsKindNeedsReturnDelivery(deliveryRecord.kind) &&
			deliveryRecord.status !== "delivering" &&
			deliveryRecord.status !== "completed"
		) {
			await ctx.db.patch(order.deliveryId!, {
				status: "at-shop",
				updatedAt: now,
			});
		}

		const needsDeliveryDispatch = Boolean(
			deliveryRecord && logisticsKindNeedsReturnDelivery(deliveryRecord.kind),
		);

		return {
			orderId: args.orderId,
			status: "ready-for-pickup" as const,
			needsDeliveryDispatch,
			releasedRack: Boolean(previousRackId),
		};
	},
});

export const markDeliveryComplete = mutation({
	args: { orderId: v.id("orders") },
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const order = await ctx.db.get(args.orderId);
		if (!order) throw new Error("Order not found");
		if (order.status === "cancelled" || order.status === "delivered") {
			throw new Error("Order is already closed");
		}

		const delivery = order.deliveryId
			? await ctx.db.get(order.deliveryId)
			: null;

		if (!order.requiresLogistics || !delivery) {
			if (order.status !== "ready-for-pickup") {
				throw new Error("Order must be ready before customer handoff");
			}
		} else if (delivery.kind === "pickup-only") {
			if (order.status !== "ready-for-pickup") {
				throw new Error("Pickup-only orders complete when ready for customer pickup");
			}
		} else if (order.status !== "on-delivery") {
			throw new Error("Order must be out for delivery");
		}

		const now = Date.now();
		if (order.deliveryId) {
			await ctx.db.patch(order.deliveryId, {
				status: "completed",
				updatedAt: now,
			});
			if (delivery?.deliveryCourierId) {
				await releaseCourierIfIdle(ctx, delivery.deliveryCourierId);
			}
		}

		await ctx.db.patch(args.orderId, {
			status: "delivered",
			completedAt: now,
			updatedAt: now,
		});

		if (order.rackId) {
			await syncRackStatusAfterOrderChange(ctx, order.rackId);
		}

		return { orderId: args.orderId, status: "delivered" as const };
	},
});