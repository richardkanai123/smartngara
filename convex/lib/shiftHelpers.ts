import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel, Doc, Id } from "../_generated/dataModel";
import { getRoleForUserId } from "./authHelpers";

type Ctx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

export async function getStaffProfileForUserId(
	ctx: Ctx,
	userId: string,
): Promise<Doc<"staff"> | null> {
	const role = await getRoleForUserId(ctx, userId);
	if (role !== "staff") return null;

	return await ctx.db
		.query("staff")
		.withIndex("by_userId", (q) => q.eq("userId", userId))
		.first();
}

export async function getOpenShiftForStaff(
	ctx: Ctx,
	staffId: Id<"staff">,
): Promise<Doc<"staffShifts"> | null> {
	return await ctx.db
		.query("staffShifts")
		.withIndex("by_staffId_status", (q) =>
			q.eq("staffId", staffId).eq("status", "open"),
		)
		.first();
}

export async function assertStaffOnDuty(
	ctx: Ctx,
	staffId: Id<"staff">,
): Promise<Doc<"staff">> {
	const staff = await ctx.db.get(staffId);
	if (!staff) {
		throw new Error("Staff member not found");
	}
	if (staff.status === "suspended") {
		throw new Error("Your account is suspended");
	}
	if (staff.status === "on-rest") {
		throw new Error("You are on rest and cannot perform shop actions");
	}
	if (staff.status !== "on-duty") {
		throw new Error("You must be on duty to perform this action");
	}
	return staff;
}

export async function requireOnDutyStaffForUser(
	ctx: Ctx,
	userId: string,
): Promise<Doc<"staff">> {
	const staff = await getStaffProfileForUserId(ctx, userId);
	if (!staff) {
		throw new Error("Staff profile not found");
	}
	return await assertStaffOnDuty(ctx, staff._id);
}
