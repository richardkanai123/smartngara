import { defineTable } from "convex/server";
import { v } from "convex/values";

export const racks = defineTable({
	label: v.string(),
	size: v.union(v.literal("small"), v.literal("medium"), v.literal("large")),
	location: v.string(),
	status: v.union(
		v.literal("available"),
		v.literal("occupied"),
		v.literal("maintenance"),
		v.literal("out-of-order"),
		v.literal("full"),
	),
	maxOrders: v.number(),
	currentOrders: v.optional(v.id("orders")),
	isReserved: v.boolean(),
	createdAt: v.number(),
	updatedAt: v.number(),
})
	.index("by_label", ["label"])
	.index("by_status", ["status"]);
