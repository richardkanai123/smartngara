import { defineTable } from "convex/server";
import { v } from "convex/values";

export const clients = defineTable({
    userId: v.optional(v.string()),
    name: v.string(),
    phone: v.string(),
    email: v.optional(v.string()),
    pickupPoint: v.string(),
    isWalkIn: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
})
    .index("by_userId", ["userId"])
    .index("by_phone", ["phone"])
    .index("by_email", ["email"])
    .index("by_isWalkIn", ["isWalkIn"]);
