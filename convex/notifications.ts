import { defineTable } from "convex/server";
import { v } from "convex/values";

export const notifications = defineTable({
	userId: v.string(),
	title: v.string(),
	message: v.string(),
	type: v.union(
		v.literal("info"),
		v.literal("success"),
		v.literal("warning"),
		v.literal("error"),
	),
	url: v.optional(v.string()),
	createdAt: v.number(),
	readAt: v.optional(v.number()),
})
	.index("by_user", ["userId"])
	.index("by_user_created", ["userId", "createdAt"])
	.index("by_user_read", ["userId", "readAt"]);
