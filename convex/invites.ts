import { defineTable } from "convex/server";
import { v } from "convex/values";

export const invites = defineTable({
    email: v.string(),
    role: v.union(
        v.literal("client"),
        v.literal("courier"),
        v.literal("staff"),
    ),
    invitedBy: v.string(),
    token: v.string(),
    status: v.union(
        v.literal("pending"),
        v.literal("accepted"),
        v.literal("expired"),
        v.literal("revoked"),
    ),
    createdAt: v.number(),
    expiresAt: v.number(),
    acceptedAt: v.optional(v.number()),
    userId: v.optional(v.string()),
})
    .index("by_token", ["token"])
    .index("by_email_status", ["email", "status"])
    .index("by_status", ["status"]);
