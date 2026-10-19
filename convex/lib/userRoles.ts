import { authComponent } from "@convex/auth";
import { mutation, query } from "../_generated/server";
import { getRoleForUserId, requireRole, upsertUserRole } from "./authHelpers";
import { v } from "convex/values";



export const getMyRole = query({
    args: {},
    handler: async (ctx) => {
        const user = await authComponent.getAuthUser(ctx);
        if (!user) return null;
        return await getRoleForUserId(ctx, user._id);
    },
});

export const getCurrentUserWithRole = query({
    args: {},
    handler: async (ctx) => {
        const user = await authComponent.getAuthUser(ctx);
        if (!user) return null;
        const role = await getRoleForUserId(ctx, user._id);
        return { user, role };
    },
});

/** After public register (no invite): client only */
export const assignClientRoleAfterSignup = mutation({
    args: { userId: v.string() },
    handler: async (ctx, args) => {
        const caller = await authComponent.getAuthUser(ctx);
        if (!caller || caller._id !== args.userId) {
            throw new Error("Can only assign role for yourself");
        }
        await upsertUserRole(ctx, {
            userId: args.userId,
            role: "client",
        });
        return { role: "client" as const };
    },
});

export const updateUserRole = mutation({
    args: {
        userId: v.string(),
        newRole: v.union(
            v.literal("admin"),
            v.literal("client"),
            v.literal("courier"),
            v.literal("staff"),
        ),
    },
    handler: async (ctx, args) => {
        const { user: admin } = await requireRole(ctx, "admin");
        if (admin._id === args.userId && args.newRole !== "admin") {
            throw new Error("Cannot remove your own admin role");
        }
        const existing = await ctx.db
            .query("userRoles")
            .withIndex("by_userId", (q) => q.eq("userId", args.userId))
            .first();
        const now = Date.now();
        if (existing) {
            await ctx.db.patch(existing._id, {
                role: args.newRole,
                updatedAt: now,
            });
        } else {
            await ctx.db.insert("userRoles", {
                userId: args.userId,
                role: args.newRole,
                createdAt: now,
                createdBy: admin._id,
            });
        }
        return { role: args.newRole };
    },
});
