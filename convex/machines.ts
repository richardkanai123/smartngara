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
	createdAt: v.optional(v.number()),
	updatedAt: v.optional(v.number()),
})
	.index("by_title", ["title"])
	.index("by_status", ["status"])
	.index("by_currentOrderId", ["currentOrderId"]);



