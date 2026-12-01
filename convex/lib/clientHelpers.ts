import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel, Doc, Id } from "../_generated/dataModel";
import type { AppRole } from "./authHelpers";
import { assertStaffOnDuty, requireOnDutyStaffForUser } from "./shiftHelpers";

type ClientCtx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

export function normalizePhone(phone: string): string {
	return phone.replace(/[\s-]/g, "").trim();
}

export function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

export async function findClientByPhone(
	ctx: ClientCtx,
	phone: string,
): Promise<Doc<"clients"> | null> {
	const normalized = normalizePhone(phone);
	if (!normalized) return null;

	return await ctx.db
		.query("clients")
		.withIndex("by_phone", (q) => q.eq("phone", normalized))
		.first();
}

export async function findClientByEmail(
	ctx: ClientCtx,
	email: string,
): Promise<Doc<"clients"> | null> {
	const normalized = normalizeEmail(email);
	if (!normalized) return null;

	return await ctx.db
		.query("clients")
		.withIndex("by_email", (q) => q.eq("email", normalized))
		.first();
}

type FindOrCreateWalkInResult = {
	clientId: Id<"clients">;
	created: boolean;
	client: Doc<"clients">;
};

export async function findOrCreateWalkInClient(
	ctx: GenericMutationCtx<DataModel>,
	args: {
		name: string;
		phone?: string;
		email?: string;
		pickupPoint?: string;
		deliveryAddress?: string;
	},
): Promise<FindOrCreateWalkInResult> {
	const name = args.name.trim();
	if (!name) {
		throw new Error("Client name is required");
	}

	const phone = args.phone ? normalizePhone(args.phone) : undefined;
	if (phone !== undefined && !phone) {
		throw new Error("Phone cannot be empty");
	}

	const email = args.email ? normalizeEmail(args.email) : undefined;
	if (email !== undefined && !email) {
		throw new Error("Email cannot be empty");
	}

	const pickupPoint = args.pickupPoint?.trim() || undefined;
	const deliveryAddress = args.deliveryAddress?.trim() || undefined;

	const now = Date.now();

	if (phone) {
		const existing = await findClientByPhone(ctx, phone);
		if (existing) {
			if (existing.userId) {
				return { clientId: existing._id, created: false, client: existing };
			}
			await ctx.db.patch(existing._id, {
				name,
				phone,
				email: email ?? existing.email,
				...(pickupPoint !== undefined ? { pickupPoint } : {}),
				...(deliveryAddress !== undefined ? { deliveryAddress } : {}),
				updatedAt: now,
			});
			const client = await ctx.db.get(existing._id);
			if (!client) throw new Error("Client not found after update");
			return { clientId: existing._id, created: false, client };
		}
	}

	if (email) {
		const existing = await findClientByEmail(ctx, email);
		if (existing) {
			if (existing.userId) {
				return { clientId: existing._id, created: false, client: existing };
			}
			await ctx.db.patch(existing._id, {
				name,
				phone: phone ?? existing.phone,
				email,
				...(pickupPoint !== undefined ? { pickupPoint } : {}),
				...(deliveryAddress !== undefined ? { deliveryAddress } : {}),
				updatedAt: now,
			});
			const client = await ctx.db.get(existing._id);
			if (!client) throw new Error("Client not found after update");
			return { clientId: existing._id, created: false, client };
		}
	}

	const clientId = await ctx.db.insert("clients", {
		name,
		phone,
		email,
		pickupPoint,
		deliveryAddress,
		isWalkIn: true,
		createdAt: now,
		updatedAt: now,
	});
	const client = await ctx.db.get(clientId);
	if (!client) throw new Error("Client not found after create");
	return { clientId, created: true, client };
}

export async function linkWalkInClientForSignup(
	ctx: GenericMutationCtx<DataModel>,
	user: {
		_id: string;
		name: string;
		email?: string | null;
		phoneNumber?: string | null;
	},
): Promise<{ linked: boolean; clientId: Id<"clients"> } | null> {
	const phone = user.phoneNumber ? normalizePhone(user.phoneNumber) : undefined;
	const email = user.email ? normalizeEmail(user.email) : undefined;

	const candidates: Doc<"clients">[] = [];

	if (phone) {
		const byPhone = await findClientByPhone(ctx, phone);
		if (byPhone) candidates.push(byPhone);
	}
	if (email) {
		const byEmail = await findClientByEmail(ctx, email);
		if (byEmail && !candidates.some((c) => c._id === byEmail._id)) {
			candidates.push(byEmail);
		}
	}

	const linkable = candidates.find((c) => !c.userId || c.isWalkIn);
	if (!linkable) {
		for (const c of candidates) {
			if (c.userId && c.userId !== user._id) {
				throw new Error("This contact is already linked to another account");
			}
		}
		return null;
	}

	if (linkable.userId === user._id) {
		return { linked: false, clientId: linkable._id };
	}

	const now = Date.now();
	await ctx.db.patch(linkable._id, {
		userId: user._id,
		isWalkIn: false,
		name: user.name.trim() || linkable.name,
		phone: phone ?? linkable.phone,
		email: email ?? linkable.email,
		updatedAt: now,
	});

	return { linked: true, clientId: linkable._id };
}

export async function resolveOrderHandlerStaffId(
	ctx: GenericMutationCtx<DataModel>,
	user: { _id: string },
	role: AppRole,
	handledByStaffId?: Id<"staff">,
): Promise<Id<"staff">> {
	if (role === "staff") {
		const staff = await requireOnDutyStaffForUser(ctx, user._id);
		if (handledByStaffId && handledByStaffId !== staff._id) {
			throw new Error("You can only create orders under your own staff profile");
		}
		return staff._id;
	}

	if (role === "admin") {
		if (!handledByStaffId) {
			throw new Error("Select the on-duty staff member handling this order");
		}
		await assertStaffOnDuty(ctx, handledByStaffId);
		return handledByStaffId;
	}

	throw new Error("Forbidden");
}

const ORDER_NUMBER_COUNTER_KEY = "order";

export async function allocateOrderNumber(
	ctx: GenericMutationCtx<DataModel>,
): Promise<string> {
	const now = Date.now();
	const existing = await ctx.db
		.query("counters")
		.withIndex("by_key", (q) => q.eq("key", ORDER_NUMBER_COUNTER_KEY))
		.first();

	let seq: number;
	if (existing) {
		seq = existing.seq + 1;
		await ctx.db.patch(existing._id, { seq, updatedAt: now });
	} else {
		seq = 1;
		await ctx.db.insert("counters", {
			key: ORDER_NUMBER_COUNTER_KEY,
			seq,
			updatedAt: now,
		});
	}

	return `ORD-${String(seq).padStart(6, "0")}`;
}