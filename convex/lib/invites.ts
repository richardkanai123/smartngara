import { v } from "convex/values";
import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import {
	getAuthUserOrNull,
	getRoleForUserId,
	requireRole,
} from "./authHelpers";

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const inviteRoleValidator = v.union(
	v.literal("client"),
	v.literal("courier"),
	v.literal("staff"),
);

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

function generateInviteToken(): string {
	return crypto.randomUUID();
}

function buildRegisterUrl(token: string): string {
	const siteUrl = process.env.NEXT_PUBLIC_URL ?? "http://localhost:3000";
	return `${siteUrl.replace(/\/$/, "")}/register?token=${token}`;
}

function logInviteEmail(args: {
	email: string;
	role: string;
	registerUrl: string;
}) {
	console.log("=".repeat(60));
	console.log("INVITATION EMAIL");
	console.log("=".repeat(60));
	console.log(`To: ${args.email}`);
	console.log(`Subject: You've been invited to Smart Ng'ara`);
	console.log("-".repeat(60));
	console.log(`You've been invited to join as a ${args.role}.`);
	console.log(`Register: ${args.registerUrl}`);
	console.log("This invitation expires in 7 days.");
	console.log("=".repeat(60));
}

type InviteCtx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

type InviteEligibility =
	| { canInvite: true }
	| {
			canInvite: false;
			reason: "active_pending" | "already_accepted";
			expiresAt?: number;
	  };

async function expireStalePendingInvite(
	ctx: GenericMutationCtx<DataModel>,
	email: string,
): Promise<void> {
	const pending = await ctx.db
		.query("invites")
		.withIndex("by_email_status", (q) =>
			q.eq("email", email).eq("status", "pending"),
		)
		.first();

	if (pending && Date.now() > pending.expiresAt) {
		await ctx.db.patch(pending._id, { status: "expired" });
	}
}

async function resolveInviteEligibility(
	ctx: InviteCtx,
	email: string,
): Promise<InviteEligibility> {
	const now = Date.now();

	const pending = await ctx.db
		.query("invites")
		.withIndex("by_email_status", (q) =>
			q.eq("email", email).eq("status", "pending"),
		)
		.first();

	if (pending && now <= pending.expiresAt) {
		return {
			canInvite: false,
			reason: "active_pending",
			expiresAt: pending.expiresAt,
		};
	}

	const accepted = await ctx.db
		.query("invites")
		.withIndex("by_email_status", (q) =>
			q.eq("email", email).eq("status", "accepted"),
		)
		.first();

	if (accepted) {
		return { canInvite: false, reason: "already_accepted" };
	}

	return { canInvite: true };
}

function eligibilityMessage(eligibility: InviteEligibility): string | null {
	if (eligibility.canInvite) return null;
	if (eligibility.reason === "already_accepted") {
		return "This email has already completed registration.";
	}
	if (eligibility.expiresAt) {
		return `A pending invitation is still active until ${new Date(eligibility.expiresAt).toLocaleString()}. Revoke it or wait until it expires.`;
	}
	return "A pending invitation already exists for this email.";
}

/** Admin: check whether a new invite can be created for an email. */
export const getInviteEligibilityForEmail = query({
	args: { email: v.string() },
	handler: async (ctx, args) => {
		const user = await getAuthUserOrNull(ctx);
		if (!user) return null;
		const role = await getRoleForUserId(ctx, user._id);
		if (role !== "admin") return null;

		const email = normalizeEmail(args.email);
		if (!email.includes("@")) {
			return { canInvite: false, message: "Enter a valid email address." };
		}

		const eligibility = await resolveInviteEligibility(ctx, email);
		return {
			canInvite: eligibility.canInvite,
			message: eligibilityMessage(eligibility),
		};
	},
});

/** Admin: create a pending invite and log the registration link. */
export const createInvite = mutation({
	args: {
		email: v.string(),
		role: inviteRoleValidator,
	},
	handler: async (ctx, args) => {
		const { user: admin } = await requireRole(ctx, "admin");

		const email = normalizeEmail(args.email);
		if (!email.includes("@")) {
			throw new Error("Invalid email address");
		}

		await expireStalePendingInvite(ctx, email);

		const eligibility = await resolveInviteEligibility(ctx, email);
		if (!eligibility.canInvite) {
			const message = eligibilityMessage(eligibility);
			throw new Error(message ?? "Cannot create invitation for this email");
		}

		const token = generateInviteToken();
		const now = Date.now();

		const inviteId = await ctx.db.insert("invites", {
			email,
			role: args.role,
			invitedBy: admin._id,
			token,
			status: "pending",
			createdAt: now,
			expiresAt: now + INVITE_TTL_MS,
		});

		const registerUrl = buildRegisterUrl(token);
		logInviteEmail({ email, role: args.role, registerUrl });

		return {
			inviteId,
			email,
			role: args.role,
			registerUrl,
			expiresAt: now + INVITE_TTL_MS,
		};
	},
});

/** Admin: list recent invites (newest first). */
export const listInvites = query({
	args: {
		status: v.optional(
			v.union(
				v.literal("pending"),
				v.literal("accepted"),
				v.literal("expired"),
				v.literal("revoked"),
			),
		),
	},
	handler: async (ctx, args) => {
		const user = await getAuthUserOrNull(ctx);
		if (!user) return null;
		const role = await getRoleForUserId(ctx, user._id);
		if (role !== "admin") return null;

		const rows = args.status
			? await ctx.db
				.query("invites")
				.withIndex("by_status", (q) => q.eq("status", args.status!))
				.order("desc")
				.take(100)
			: await ctx.db.query("invites").order("desc").take(100);

		const now = Date.now();

		return rows.map((invite) => ({
			_id: invite._id,
			email: invite.email,
			role: invite.role,
			status:
				invite.status === "pending" && now > invite.expiresAt
					? ("expired" as const)
					: invite.status,
			createdAt: invite.createdAt,
			expiresAt: invite.expiresAt,
			acceptedAt: invite.acceptedAt,
		}));
	},
});

/** Admin: revoke a pending invite. */
export const revokeInvite = mutation({
	args: {
		inviteId: v.id("invites"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, "admin");

		const invite = await ctx.db.get(args.inviteId);
		if (!invite) throw new Error("Invite not found");
		if (invite.status !== "pending") {
			throw new Error("Can only revoke pending invites");
		}

		await ctx.db.patch(args.inviteId, { status: "revoked" });

		return { success: true as const };
	},
});

/** Admin: permanently remove an invite (not allowed for accepted invites). */
export const deleteInvite = mutation({
	args: {
		inviteId: v.id("invites"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, "admin");

		const invite = await ctx.db.get(args.inviteId);
		if (!invite) throw new Error("Invite not found");
		if (invite.status === "accepted") {
			throw new Error("Cannot delete an accepted invitation");
		}

		await ctx.db.delete(args.inviteId);

		return { success: true as const };
	},
});
