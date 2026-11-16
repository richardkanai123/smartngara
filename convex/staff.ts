import { defineTable } from "convex/server";
import { v } from "convex/values";

export const staff = defineTable({
    userId: v.string(),
    name: v.string(),
    email: v.string(),
    phone: v.string(),
    idNumber: v.optional(v.string()),
    status: v.union(v.literal("on-duty"), v.literal("off-duty"), v.literal("suspended"), v.literal("on-rest")),
    onboardingCompletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
})
    .index("by_userId", ["userId"])
    .index("by_status", ["status"])
    .index("by_idNumber", ["idNumber"]);
