import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { getAuthUserOrNull, requireAuthUser, requireRole } from "./authHelpers";
import {
	getOpenShiftForStaff,
	getStaffProfileForUserId,
} from "./shiftHelpers";

const RECENT_CLOSED_PER_STAFF = 5;
const SHIFT_HISTORY_LIMIT = 100;

export const startShift = mutation({
	args: {},
	handler: async (ctx) => {
		const user = await requireAuthUser(ctx);
		const staff = await getStaffProfileForUserId(ctx, user._id);
		if (!staff) {
			return { started: false as const, reason: "not_staff" as const };
		}
		if (!staff.onboardingCompletedAt) {
			return { started: false as const, reason: "onboarding_incomplete" as const };
		}
		if (staff.status === "suspended") {
			return { started: false as const, reason: "suspended" as const };
		}
		if (staff.status === "on-rest") {
			return { started: false as const, reason: "on_rest" as const };
		}

		const existing = await getOpenShiftForStaff(ctx, staff._id);
		if (existing) {
			return {
				started: false as const,
				reason: "already_open" as const,
				shiftId: existing._id,
				startedAt: existing.startedAt,
			};
		}

		const now = Date.now();
		const shiftId = await ctx.db.insert("staffShifts", {
			staffId: staff._id,
			userId: user._id,
			startedAt: now,
			status: "open",
			createdAt: now,
			updatedAt: now,
		});

		await ctx.db.patch(staff._id, {
			status: "on-duty",
			updatedAt: now,
		});

		return { started: true as const, shiftId, startedAt: now };
	},
});

export const endShift = mutation({
	args: {},
	handler: async (ctx) => {
		const user = await requireAuthUser(ctx);
		const staff = await getStaffProfileForUserId(ctx, user._id);
		if (!staff) {
			return { ended: false as const, reason: "not_staff" as const };
		}

		const now = Date.now();
		const open = await getOpenShiftForStaff(ctx, staff._id);

		if (open) {
			await ctx.db.patch(open._id, {
				status: "closed",
				endedAt: now,
				endReason: "logout",
				updatedAt: now,
			});
		}

		if (staff.status !== "off-duty") {
			await ctx.db.patch(staff._id, {
				status: "off-duty",
				updatedAt: now,
			});
		}

		return { ended: Boolean(open), shiftId: open?._id ?? null };
	},
});

export const getMyOpenShift = query({
	args: {},
	handler: async (ctx) => {
		const user = await getAuthUserOrNull(ctx);
		if (!user) return null;

		const staff = await getStaffProfileForUserId(ctx, user._id);
		if (!staff) return null;

		const open = await getOpenShiftForStaff(ctx, staff._id);
		if (!open) {
			return {
				staffId: staff._id,
				status: staff.status,
				shift: null,
			};
		}

		return {
			staffId: staff._id,
			status: staff.status,
			shift: {
				id: open._id,
				startedAt: open.startedAt,
			},
		};
	},
});

export const listShiftsForAdmin = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, "admin");

		const now = Date.now();
		const staff = await ctx.db.query("staff").collect();

		const roster = await Promise.all(
			staff.map(async (member) => {
				const open = await getOpenShiftForStaff(ctx, member._id);

				const shiftHistory = await ctx.db
					.query("staffShifts")
					.withIndex("by_staffId_startedAt", (q) => q.eq("staffId", member._id))
					.order("desc")
					.collect();
				const closed = shiftHistory
					.filter((shift) => shift.status === "closed")
					.slice(0, RECENT_CLOSED_PER_STAFF);

				return {
					id: member._id,
					name: member.name,
					email: member.email,
					phone: member.phone,
					idNumber: member.idNumber ?? null,
					status: member.status,
					onboardingComplete: Boolean(member.onboardingCompletedAt),
					openShift: open
						? { id: open._id, startedAt: open.startedAt }
						: null,
					recentClosedShifts: closed.map((shift) => ({
						id: shift._id,
						startedAt: shift.startedAt,
						endedAt: shift.endedAt ?? null,
					})),
				};
			}),
		);

		roster.sort((a, b) => a.name.localeCompare(b.name));

		const onDuty = roster.filter((row) => row.status === "on-duty").length;

		return {
			generatedAt: now,
			onDuty,
			roster,
		};
	},
});

export const listShiftBoardForAdmin = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, "admin");

		const now = Date.now();
		const staffRows = await ctx.db.query("staff").collect();
		const staffById = new Map(staffRows.map((row) => [row._id, row]));

		const openRows = await ctx.db
			.query("staffShifts")
			.withIndex("by_status_startedAt", (q) => q.eq("status", "open"))
			.order("desc")
			.collect();

		const openShifts = openRows.map((shift) => {
			const member = staffById.get(shift.staffId);
			return {
				id: shift._id,
				staffId: shift.staffId,
				staffName: member?.name ?? "Unknown",
				staffEmail: member?.email ?? "",
				startedAt: shift.startedAt,
			};
		});

		const closedRows = await ctx.db
			.query("staffShifts")
			.withIndex("by_status_startedAt", (q) => q.eq("status", "closed"))
			.order("desc")
			.take(SHIFT_HISTORY_LIMIT);

		const closedShifts = closedRows.map((shift) => {
			const member = staffById.get(shift.staffId);
			return {
				id: shift._id,
				staffName: member?.name ?? "Unknown",
				startedAt: shift.startedAt,
				endedAt: shift.endedAt ?? null,
				endReason: shift.endReason ?? null,
			};
		});

		return {
			generatedAt: now,
			openCount: openShifts.length,
			onDuty: staffRows.filter((row) => row.status === "on-duty").length,
			openShifts,
			closedShifts,
		};
	},
});

export const adminCloseShift = mutation({
	args: {
		shiftId: v.id("staffShifts"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, "admin");

		const shift = await ctx.db.get(args.shiftId);
		if (!shift) {
			throw new Error("Shift not found");
		}
		if (shift.status !== "open") {
			throw new Error("This shift is already closed");
		}

		const now = Date.now();
		await ctx.db.patch(args.shiftId, {
			status: "closed",
			endedAt: now,
			endReason: "admin",
			updatedAt: now,
		});

		const staff = await ctx.db.get(shift.staffId);
		if (staff && staff.status !== "off-duty") {
			await ctx.db.patch(shift.staffId, {
				status: "off-duty",
				updatedAt: now,
			});
		}

		return { closed: true as const, endedAt: now };
	},
});
