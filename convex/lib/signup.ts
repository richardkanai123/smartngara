import { v } from "convex/values";
import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel, Doc } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import type { AppRole } from "./authHelpers";
import { linkWalkInClientForSignup } from "./clientHelpers";
import { requireAuthUser, upsertUserRole } from "./authHelpers";

type InviteCtx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

type SignupProfileRole = Extract<AppRole, "client" | "staff" | "courier">;

type AuthUserForProfile = {
	_id: string;
	name: string;
	email?: string | null;
	phoneNumber?: string | null;
};

async function ensureProfileForRole(
	ctx: GenericMutationCtx<DataModel>,
	user: AuthUserForProfile,
	role: SignupProfileRole,
): Promise<{ created: boolean }> {
	const now = Date.now();
	const userId = user._id;
	const name = user.name;
	const email = user.email ?? undefined;
	const phone = user.phoneNumber ?? "";

	switch (role) {
		case "client": {
			const existing = await ctx.db
				.query("clients")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.first();
			if (existing) return { created: false };

			const linked = await linkWalkInClientForSignup(ctx, user);
			if (linked) return { created: false };

			await ctx.db.insert("clients", {
				userId,
				name,
				phone: phone || undefined,
				email,
				isWalkIn: false,
				createdAt: now,
				updatedAt: now,
			});
			return { created: true };
		}
		case "staff": {
			const existing = await ctx.db
				.query("staff")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.first();
			if (existing) return { created: false };

			if (!email) {
				throw new Error("Account email is required for staff profile");
			}

			await ctx.db.insert("staff", {
				userId,
				name,
				email,
				phone,
				status: "off-duty",
				createdAt: now,
				updatedAt: now,
			});
			return { created: true };
		}
		case "courier": {
			const existing = await ctx.db
				.query("couriers")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.first();
			if (existing) return { created: false };

			if (!email) {
				throw new Error("Account email is required for courier profile");
			}

			await ctx.db.insert("couriers", {
				userId,
				name,
				email,
				phone,
				vehicle: "motorcycle",
				status: "off-duty",
				createdAt: now,
				updatedAt: now,
			});
			return { created: true };
		}
	}
}

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

async function getPendingInvite(
	ctx: InviteCtx,
	token: string,
): Promise<Doc<"invites"> | null> {
	const invite = await ctx.db
		.query("invites")
		.withIndex("by_token", (q) => q.eq("token", token))
		.first();

	if (!invite || invite.status !== "pending") {
		return null;
	}
	if (Date.now() > invite.expiresAt) {
		return null;
	}
	return invite;
}

/** Public: preview invite before register (email lock, role hint). */
export const validateInviteToken = query({
	args: { token: v.string() },
	handler: async (ctx, args) => {
		const token = args.token.trim();
		if (!token) return null;

		const invite = await getPendingInvite(ctx, token);
		if (!invite) return null;

		return {
			email: invite.email,
			role: invite.role,
			expiresAt: invite.expiresAt,
		};
	},
});

/**
 * Call once after Better Auth sign-up while the session is active.
 * No token → client role. With token → role from invite and mark invite accepted.
 */
export const completeSignup = mutation({
	args: {
		inviteToken: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const user = await requireAuthUser(ctx);
		const token = args.inviteToken?.trim();

		let role: SignupProfileRole;

		if (!token) {
			role = "client";
			await upsertUserRole(ctx, {
				userId: user._id,
				role,
			});
		} else {
			const invite = await getPendingInvite(ctx, token);
			if (!invite) {
				throw new Error("Invalid or expired invite");
			}

			const userEmail = user.email;
			if (!userEmail) {
				throw new Error("Account email is required to accept an invite");
			}
			if (normalizeEmail(userEmail) !== normalizeEmail(invite.email)) {
				throw new Error("This invite was sent to a different email address");
			}

			role = invite.role;
			await upsertUserRole(ctx, {
				userId: user._id,
				role,
				createdBy: invite.invitedBy,
			});

			await ctx.db.patch(invite._id, {
				status: "accepted",
				acceptedAt: Date.now(),
				userId: user._id,
			});
		}

		const { created: profileCreated } = await ensureProfileForRole(
			ctx,
			user,
			role,
		);

		return { role, profileCreated };
	},
});
