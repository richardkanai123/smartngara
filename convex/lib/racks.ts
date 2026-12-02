import { mutation, query } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel } from "../_generated/dataModel";
import { requireRole } from "./authHelpers";
import { v } from "convex/values";

const rackSize = v.union(
	v.literal("small"),
	v.literal("medium"),
	v.literal("large"),
);

const rackStatus = v.union(
	v.literal("available"),
	v.literal("occupied"),
	v.literal("maintenance"),
	v.literal("out-of-order"),
	v.literal("full"),
);

const ACTIVE_ORDER_STATUSES = new Set([
	"pending",
	"processing",
	"ready-for-pickup",
	"in-transit",
	"on-delivery",
]);

type RackCtx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

async function countActiveOrdersOnRack(ctx: RackCtx, rackId: Id<"racks">) {
	const orders = await ctx.db
		.query("orders")
		.withIndex("by_rackId", (q) => q.eq("rackId", rackId))
		.collect();
	return orders.filter((o) =>
		ACTIVE_ORDER_STATUSES.has(o.status),
	).length;
}

function deriveOperationalStatus(activeOrderCount: number, maxOrders: number) {
	if (activeOrderCount === 0) return "available" as const;
	if (activeOrderCount >= maxOrders) return "full" as const;
	return "occupied" as const;
}

async function syncOperationalRackStatus(
	ctx: GenericMutationCtx<DataModel>,
	rackId: Id<"racks">,
) {
	const rack = await ctx.db.get(rackId);
	if (!rack) throw new Error("Rack not found");
	if (rack.status === "maintenance" || rack.status === "out-of-order") {
		return rack.status;
	}

	const activeOrderCount = await countActiveOrdersOnRack(ctx, rackId);
	const status = deriveOperationalStatus(activeOrderCount, rack.maxOrders);
	if (status !== rack.status) {
		await ctx.db.patch(rackId, { status, updatedAt: Date.now() });
	}
	return status;
}

function evaluateRackAvailability(
	rack: Pick<Doc<"racks">, "status" | "maxOrders" | "isReserved">,
	activeOrderCount: number,
) {
	const reasons: string[] = [];

	if (rack.status === "maintenance") {
		reasons.push("Rack is under maintenance");
	}
	if (rack.status === "out-of-order") {
		reasons.push("Rack is out of order");
	}
	if (rack.isReserved) {
		reasons.push("Rack is reserved");
	}
	if (activeOrderCount >= rack.maxOrders) {
		reasons.push("Rack is at capacity");
	}

	const blockedByOps =
		rack.status === "maintenance" ||
		rack.status === "out-of-order" ||
		rack.isReserved;
	const atCapacity = activeOrderCount >= rack.maxOrders;

	return {
		available: !blockedByOps && !atCapacity,
		activeOrderCount,
		capacityRemaining: Math.max(0, rack.maxOrders - activeOrderCount),
		reasons,
	};
}

export const listRacksForAdmin = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, "admin");

		const racks = await ctx.db.query("racks").collect();
		racks.sort((a, b) => a.label.localeCompare(b.label));

		const counts = {
			available: 0,
			occupied: 0,
			maintenance: 0,
			"out-of-order": 0,
			full: 0,
		} as Record<(typeof racks)[0]["status"], number>;

		for (const rack of racks) {
			counts[rack.status] += 1;
		}

		const racksWithUsage = await Promise.all(
			racks.map(async (rack) => {
				const activeOrderCount = await countActiveOrdersOnRack(ctx, rack._id);
				return {
					id: rack._id,
					label: rack.label,
					size: rack.size,
					location: rack.location,
					status: rack.status,
					maxOrders: rack.maxOrders,
					isReserved: rack.isReserved,
					activeOrderCount,
					updatedAt: rack.updatedAt,
				};
			}),
		);

		return {
			racks: racksWithUsage,
			counts,
			total: racks.length,
		};
	},
});

export const listOrdersOnRackForAdmin = query({
	args: {
		rackId: v.id("racks"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const rack = await ctx.db.get(args.rackId);
		if (!rack) return null;

		const orders = await ctx.db
			.query("orders")
			.withIndex("by_rackId", (q) => q.eq("rackId", args.rackId))
			.collect();

		const active = orders
			.filter((o) => ACTIVE_ORDER_STATUSES.has(o.status))
			.sort((a, b) => b.updatedAt - a.updatedAt);

		return {
			rackId: args.rackId,
			activeOrderCount: active.length,
			maxOrders: rack.maxOrders,
			orders: active.map((o) => ({
				id: o._id,
				orderNumber: o.orderNumber,
				status: o.status,
				updatedAt: o.updatedAt,
			})),
		};
	},
});

export const checkRackAvailability = query({
	args: {
		rackId: v.id("racks"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const rack = await ctx.db.get(args.rackId);
		if (!rack) throw new Error("Rack not found");

		const activeOrderCount = await countActiveOrdersOnRack(ctx, args.rackId);
		return {
			rackId: args.rackId,
			label: rack.label,
			...evaluateRackAvailability(rack, activeOrderCount),
		};
	},
});

export const listAvailableRacks = query({
	args: {
		size: v.optional(rackSize),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const racks = await ctx.db.query("racks").collect();
		const filtered = args.size
			? racks.filter((r) => r.size === args.size)
			: racks;

		const results = await Promise.all(
			filtered.map(async (rack) => {
				const activeOrderCount = await countActiveOrdersOnRack(ctx, rack._id);
				const availability = evaluateRackAvailability(rack, activeOrderCount);
				return {
					id: rack._id,
					label: rack.label,
					size: rack.size,
					location: rack.location,
					status: rack.status,
					maxOrders: rack.maxOrders,
					isReserved: rack.isReserved,
					...availability,
				};
			}),
		);

		return results
			.filter((r) => r.available)
			.sort((a, b) => a.label.localeCompare(b.label));
	},
});

export const createRack = mutation({
	args: {
		label: v.string(),
		size: rackSize,
		location: v.string(),
		maxOrders: v.number(),
		isReserved: v.optional(v.boolean()),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, "admin");

		const label = args.label.trim();
		if (!label) throw new Error("Label is required");

		const location = args.location.trim();
		if (!location) throw new Error("Location is required");

		if (!Number.isFinite(args.maxOrders) || args.maxOrders < 1) {
			throw new Error("maxOrders must be at least 1");
		}

		const existing = await ctx.db
			.query("racks")
			.withIndex("by_label", (q) => q.eq("label", label))
			.first();
		if (existing) throw new Error("A rack with this label already exists");

		const now = Date.now();
		return await ctx.db.insert("racks", {
			label,
			size: args.size,
			location,
			status: "available",
			maxOrders: Math.floor(args.maxOrders),
			isReserved: args.isReserved ?? false,
			createdAt: now,
			updatedAt: now,
		});
	},
});

export const updateRack = mutation({
	args: {
		rackId: v.id("racks"),
		label: v.optional(v.string()),
		size: v.optional(rackSize),
		location: v.optional(v.string()),
		maxOrders: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const rack = await ctx.db.get(args.rackId);
		if (!rack) throw new Error("Rack not found");

		const patch: Record<string, unknown> = { updatedAt: Date.now() };

		if (args.label !== undefined) {
			const label = args.label.trim();
			if (!label) throw new Error("Label is required");
			const duplicate = await ctx.db
				.query("racks")
				.withIndex("by_label", (q) => q.eq("label", label))
				.first();
			if (duplicate && duplicate._id !== args.rackId) {
				throw new Error("A rack with this label already exists");
			}
			patch.label = label;
		}

		if (args.location !== undefined) {
			const location = args.location.trim();
			if (!location) throw new Error("Location is required");
			patch.location = location;
		}

		if (args.size !== undefined) patch.size = args.size;

		if (args.maxOrders !== undefined) {
			if (!Number.isFinite(args.maxOrders) || args.maxOrders < 1) {
				throw new Error("maxOrders must be at least 1");
			}
			const activeOrderCount = await countActiveOrdersOnRack(ctx, args.rackId);
			if (activeOrderCount > Math.floor(args.maxOrders)) {
				throw new Error(
					"Cannot set maxOrders below the number of active orders on this rack",
				);
			}
			patch.maxOrders = Math.floor(args.maxOrders);
		}

		await ctx.db.patch(args.rackId, patch);
		await syncOperationalRackStatus(ctx, args.rackId);
		return args.rackId;
	},
});

export const syncRackStatus = mutation({
	args: {
		rackId: v.id("racks"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);
		const status = await syncOperationalRackStatus(ctx, args.rackId);
		return { rackId: args.rackId, status };
	},
});

export const updateRackStatus = mutation({
	args: {
		rackId: v.id("racks"),
		status: rackStatus,
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const rack = await ctx.db.get(args.rackId);
		if (!rack) throw new Error("Rack not found");

		const activeOrderCount = await countActiveOrdersOnRack(ctx, args.rackId);

		if (
			(args.status === "maintenance" || args.status === "out-of-order") &&
			activeOrderCount > 0
		) {
			throw new Error("Remove active orders from this rack before taking it offline");
		}

		if (args.status === "maintenance" || args.status === "out-of-order") {
			await ctx.db.patch(args.rackId, {
				status: args.status,
				updatedAt: Date.now(),
			});
			return args.rackId;
		}

		const refreshedMax =
			(await ctx.db.get(args.rackId))?.maxOrders ?? rack.maxOrders;
		const status = deriveOperationalStatus(activeOrderCount, refreshedMax);
		await ctx.db.patch(args.rackId, { status, updatedAt: Date.now() });
		return args.rackId;
	},
});

export const updateRackReservation = mutation({
	args: {
		rackId: v.id("racks"),
		isReserved: v.boolean(),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const rack = await ctx.db.get(args.rackId);
		if (!rack) throw new Error("Rack not found");

		if (args.isReserved && (await countActiveOrdersOnRack(ctx, args.rackId)) > 0) {
			throw new Error("Clear active orders before reserving this rack");
		}

		await ctx.db.patch(args.rackId, {
			isReserved: args.isReserved,
			updatedAt: Date.now(),
		});
		if (!args.isReserved) {
			await syncOperationalRackStatus(ctx, args.rackId);
		}
		return args.rackId;
	},
});

export const deleteRack = mutation({
	args: {
		rackId: v.id("racks"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, "admin");

		const rack = await ctx.db.get(args.rackId);
		if (!rack) throw new Error("Rack not found");

		const activeOrderCount = await countActiveOrdersOnRack(ctx, args.rackId);
		if (activeOrderCount > 0) {
			throw new Error("Cannot delete a rack with active orders");
		}

		await ctx.db.delete(args.rackId);
		return args.rackId;
	},
});