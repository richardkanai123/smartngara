import { defineTable } from "convex/server";
import { v } from "convex/values";

export const machines = defineTable({
	title: v.string(),
	description: v.string(),
	status: v.union(
		v.literal("idle"),
		v.literal("working"),
		v.literal("unavailable"),
	),
	currentOrderId: v.optional(v.id("orders")),
	handledOrders: v.optional(v.array(v.id("orders"))),
	maxWeight: v.number(),
})
	.index("by_title", ["title"])
	.index("by_status", ["status"])
	.index("by_currentOrderId", ["currentOrderId"])
	.index("by_maxWeight", ["maxWeight"]);



