import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel } from "../_generated/dataModel";
import { authComponent } from "../auth";

export type AppRole = "admin" | "client" | "courier" | "staff";

type Ctx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

export async function getAuthUserOrNull(ctx: Ctx) {
	return await authComponent.safeGetAuthUser(ctx);
}

export async function getRoleForUserId(
	ctx: Ctx,
	userId: string,
): Promise<AppRole | null> {
	const row = await ctx.db
		.query("userRoles")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.first();
	return row?.role ?? null;
}

export async function upsertUserRole(
	ctx: GenericMutationCtx<DataModel>,
	args: {
		userId: string;
		role: AppRole;
		createdBy?: string;
	},
): Promise<void> {
	const existing = await ctx.db
		.query("userRoles")
		.withIndex("by_userId", (q) => q.eq("userId", args.userId))
		.first();

	const now = Date.now();

	if (existing) {
		if (existing.role !== args.role) {
			throw new Error(`User already has role "${existing.role}"`);
		}
		return;
	}

	await ctx.db.insert("userRoles", {
		userId: args.userId,
		role: args.role,
		createdAt: now,
		createdBy: args.createdBy,
	});
}

export async function requireAuthUser(ctx: Ctx) {
	const user = await authComponent.safeGetAuthUser(ctx);
	if (!user) throw new Error("Not authenticated");
	return user;
}

export async function requireRole(ctx: Ctx, allowed: AppRole | AppRole[]) {
	const user = await requireAuthUser(ctx);
	const role = await getRoleForUserId(ctx, user._id);
	const list = Array.isArray(allowed) ? allowed : [allowed];
	if (!role || !list.includes(role)) {
		throw new Error("Forbidden");
	}
	return { user, role };
}
