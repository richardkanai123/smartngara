import { defineTable } from "convex/server";
import { v } from "convex/values";

export const userRoles = defineTable({
	userId: v.string(),
	role: v.union(
		v.literal("admin"),
		v.literal("client"),
		v.literal("courier"),
		v.literal("staff"),
	),
	createdAt: v.number(),
	createdBy: v.optional(v.string()),
	updatedAt: v.optional(v.number()),
})
	.index("by_userId", ["userId"])
	.index("by_role", ["role"]);


