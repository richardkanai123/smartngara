import { defineTable } from "convex/server";
import { v } from "convex/values";

export const deliveries = defineTable({
	orderId: v.id("orders"),
	kind: v.union(
		v.literal("pickup-only"),
		v.literal("delivery-only"),
		v.literal("round-trip"),
	),
	pickupAddress: v.optional(v.string()),
	deliveryAddress: v.optional(v.string()),
	pickupPoint: v.optional(v.string()),
	pickupCourierId: v.optional(v.id("couriers")),
	deliveryCourierId: v.optional(v.id("couriers")),
	pickupScheduledAt: v.optional(v.number()),
	deliveryScheduledAt: v.optional(v.number()),
	pickupFee: v.optional(v.number()),
	deliveryFee: v.optional(v.number()),
	status: v.union(
		v.literal("pending"),
		v.literal("picking-up"),
		v.literal("at-shop"),
		v.literal("delivering"),
		v.literal("completed"),
		v.literal("cancelled"),
	),
	createdAt: v.number(),
	updatedAt: v.number(),
})
	.index("by_orderId", ["orderId"])
	.index("by_status", ["status"])
	.index("by_pickupCourierId", ["pickupCourierId"])
	.index("by_deliveryCourierId", ["deliveryCourierId"]);
