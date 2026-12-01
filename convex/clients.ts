import { defineTable } from "convex/server";
import { v } from "convex/values";

export const clients = defineTable({
    userId: v.optional(v.string()),
    name: v.string(),
    phone: v.optional(v.string()),
    email: v.optional(v.string()),
    pickupPoint: v.optional(v.string()),
    deliveryAddress: v.optional(v.string()),
    isWalkIn: v.boolean(),
    onboardingCompletedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
})
    .index("by_userId", ["userId"])
    .index("by_phone", ["phone"])
    .index("by_email", ["email"])
    .index("by_isWalkIn", ["isWalkIn"]);
