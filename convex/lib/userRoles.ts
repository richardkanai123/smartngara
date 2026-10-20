import { mutation, query } from "../_generated/server";
import {
	getAuthUserOrNull,
	getRoleForUserId,
	requireAuthUser,
	requireRole,
	upsertUserRole,
} from "./authHelpers";
import { v } from "convex/values";



export const getMyRole = query({
	args: {},
	handler: async (ctx) => {
		const user = await getAuthUserOrNull(ctx);
		if (!user) return null;
		return await getRoleForUserId(ctx, user._id);
	},
});

export const getCurrentUserWithRole = query({
	args: {},
	handler: async (ctx) => {
		const user = await getAuthUserOrNull(ctx);
		if (!user) return null;
		const role = await getRoleForUserId(ctx, user._id);
		return { user, role };
	},
});

/** @deprecated Use `api.lib.signup.completeSignup` without `inviteToken`. */
export const assignClientRoleAfterSignup = mutation({
	args: {},
	handler: async (ctx) => {
		const caller = await requireAuthUser(ctx);
		await upsertUserRole(ctx, {
			userId: caller._id,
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
