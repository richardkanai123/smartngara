import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { GenericMutationCtx } from "convex/server";
import type { DataModel } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { requireRole } from "./authHelpers";
import { getOpenShiftForStaff } from "./shiftHelpers";

const ADMIN_SETTABLE_STATUS = v.union(
	v.literal("off-duty"),
	v.literal("suspended"),
	v.literal("on-rest"),
);

type MutationCtx = GenericMutationCtx<DataModel>;

async function closeOpenShiftAsAdmin(ctx: MutationCtx, staffId: Id<"staff">) {
	const open = await getOpenShiftForStaff(ctx, staffId);
	if (!open) return false;

	const now = Date.now();
	await ctx.db.patch(open._id, {
		status: "closed",
		endedAt: now,
		endReason: "admin",
		updatedAt: now,
	});
	return true;
}

export const listStaffForAdmin = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, "admin");

		const members = await ctx.db.query("staff").collect();
		const roster = await Promise.all(
			members.map(async (member) => {
				const open = await getOpenShiftForStaff(ctx, member._id);
				return {
					id: member._id,
					userId: member.userId,
					name: member.name,
					email: member.email,
					phone: member.phone,
					idNumber: member.idNumber ?? null,
					status: member.status,
					onboardingComplete: Boolean(member.onboardingCompletedAt),
					createdAt: member.createdAt,
					updatedAt: member.updatedAt,
					openShift: open
						? { id: open._id, startedAt: open.startedAt }
						: null,
				};
			}),
		);

		roster.sort((a, b) => a.name.localeCompare(b.name));

		const counts = {
			"on-duty": roster.filter((row) => row.status === "on-duty").length,
			"off-duty": roster.filter((row) => row.status === "off-duty").length,
			suspended: roster.filter((row) => row.status === "suspended").length,
			"on-rest": roster.filter((row) => row.status === "on-rest").length,
		};

		return {
			roster,
			counts,
			total: roster.length,
		};
	},
});

export const updateStaffProfile = mutation({
	args: {
		staffId: v.id("staff"),
		name: v.optional(v.string()),
		email: v.optional(v.string()),
		phone: v.optional(v.string()),
		idNumber: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, "admin");

		const member = await ctx.db.get(args.staffId);
		if (!member) throw new Error("Staff member not found");

		const patch: Record<string, unknown> = { updatedAt: Date.now() };

		if (args.name !== undefined) {
			const name = args.name.trim();
			if (!name) throw new Error("Name is required");
			patch.name = name;
		}

		if (args.email !== undefined) {
			const email = args.email.trim().toLowerCase();
			if (!email) throw new Error("Email is required");
			patch.email = email;
		}

		if (args.phone !== undefined) {
			const phone = args.phone.trim();
			if (!phone) throw new Error("Phone is required");
			patch.phone = phone;
		}

		if (args.idNumber !== undefined) {
			const idNumber = args.idNumber.trim();
			if (idNumber.length > 0) {
				const duplicate = await ctx.db
					.query("staff")
					.withIndex("by_idNumber", (q) => q.eq("idNumber", idNumber))
					.first();
				if (duplicate && duplicate._id !== args.staffId) {
					throw new Error("Another staff member already uses this ID number");
				}
				patch.idNumber = idNumber;
			} else {
				patch.idNumber = undefined;
			}
		}

		await ctx.db.patch(args.staffId, patch);
		return args.staffId;
	},
});

export const updateStaffStatus = mutation({
	args: {
		staffId: v.id("staff"),
		status: ADMIN_SETTABLE_STATUS,
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, "admin");

		const member = await ctx.db.get(args.staffId);
		if (!member) throw new Error("Staff member not found");

		if (member.status === args.status) {
			return { staffId: args.staffId, status: member.status, shiftClosed: false };
		}

		const shiftClosed = await closeOpenShiftAsAdmin(ctx, args.staffId);
		const now = Date.now();

		await ctx.db.patch(args.staffId, {
			status: args.status,
			updatedAt: now,
		});

		return { staffId: args.staffId, status: args.status, shiftClosed };
	},
});