import { defineTable } from "convex/server";
import { v } from "convex/values";

export const staffShifts = defineTable({
	staffId: v.id("staff"),
	userId: v.string(),
	startedAt: v.number(),
	endedAt: v.optional(v.number()),
	status: v.union(v.literal("open"), v.literal("closed")),
	endReason: v.optional(v.union(v.literal("logout"), v.literal("admin"))),
	createdAt: v.number(),
	updatedAt: v.number(),
})
	.index("by_staffId_status", ["staffId", "status"])
	.index("by_staffId_startedAt", ["staffId", "startedAt"])
	.index("by_status_startedAt", ["status", "startedAt"]);
