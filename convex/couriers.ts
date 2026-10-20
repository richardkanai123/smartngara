import { defineTable } from "convex/server";
import { v } from "convex/values";

export const couriers = defineTable({
	userId: v.string(),
	name: v.string(),
	email: v.string(),
	phone: v.string(),
	vehicle: v.union(
		v.literal("motorcycle"),
		v.literal("car"),
		v.literal("bicycle"),
		v.literal("other"),
	),
	vehicleReg: v.optional(v.string()),
	status: v.union(
		v.literal("available"),
		v.literal("in-transit"),
		v.literal("on-delivery"),
		v.literal("off-duty"),
	),
	onboardingCompletedAt: v.optional(v.number()),
	createdAt: v.number(),
	updatedAt: v.number(),
})
	.index("by_userId", ["userId"])
	.index("by_status", ["status"]);
