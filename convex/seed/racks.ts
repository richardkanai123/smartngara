import { internalMutation } from "../_generated/server";
import { v } from "convex/values";

const DEMO_RACKS = [
	{ label: "R-A1", size: "small" as const, location: "Front bay, left", status: "available" as const, maxOrders: 3 },
	{ label: "R-A2", size: "small" as const, location: "Front bay, right", status: "available" as const, maxOrders: 3 },
	{ label: "R-B1", size: "medium" as const, location: "Main floor, aisle B", status: "available" as const, maxOrders: 4 },
	{ label: "R-B2", size: "medium" as const, location: "Main floor, aisle B", status: "available" as const, maxOrders: 4 },
	{ label: "R-C1", size: "large" as const, location: "Back wall, center", status: "available" as const, maxOrders: 6 },
	{ label: "R-C2", size: "large" as const, location: "Back wall, west", status: "available" as const, maxOrders: 6 },
	{ label: "R-D1", size: "medium" as const, location: "Pickup counter side", status: "available" as const, maxOrders: 5 },
	{ label: "R-D2", size: "small" as const, location: "Pickup counter side", status: "available" as const, maxOrders: 2 },
	{
		label: "R-M1",
		size: "medium" as const,
		location: "Service corridor",
		status: "maintenance" as const,
		maxOrders: 4,
	},
	{
		label: "R-X1",
		size: "large" as const,
		location: "Loading dock",
		status: "out-of-order" as const,
		maxOrders: 6,
	},
];

export const seedDemoRacks = internalMutation({
	args: {
		skipIfAnyExist: v.optional(v.boolean()),
	},
	handler: async (ctx, args) => {
		const existing = await ctx.db.query("racks").collect();
		if (args.skipIfAnyExist && existing.length > 0) {
			return { inserted: 0, skipped: true, total: existing.length };
		}

		const labels = new Set(existing.map((r) => r.label));
		const now = Date.now();
		let inserted = 0;

		for (const rack of DEMO_RACKS) {
			if (labels.has(rack.label)) continue;
			await ctx.db.insert("racks", {
				label: rack.label,
				size: rack.size,
				location: rack.location,
				status: rack.status,
				maxOrders: rack.maxOrders,
				isReserved: false,
				createdAt: now,
				updatedAt: now,
			});
			labels.add(rack.label);
			inserted += 1;
		}

		return {
			inserted,
			skipped: false,
			total: existing.length + inserted,
		};
	},
});