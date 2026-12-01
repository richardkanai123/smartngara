import { v } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { getAuthUserOrNull, getRoleForUserId, requireRole } from "./authHelpers";
import {
	findOrCreateWalkInClient,
	normalizePhone,
} from "./clientHelpers";
import { getStaffProfileForUserId } from "./shiftHelpers";

const COUNTER_SEARCH_LIMIT = 200;
const ADMIN_CLIENT_LIST_LIMIT = 100;
const CLIENT_ORDERS_LIMIT = 40;

function clientListRow(client: Doc<"clients">) {
	return {
		id: client._id,
		name: client.name,
		phone: client.phone ?? null,
		email: client.email ?? null,
		isWalkIn: client.isWalkIn,
		hasAccount: Boolean(client.userId),
		createdAt: client.createdAt,
	};
}

function filterClientsByTerm(clients: Doc<"clients">[], term: string) {
	const phoneCandidate = normalizePhone(term);
	const lowered = term.toLowerCase();

	return clients
		.filter((client) => {
			if (client.name.toLowerCase().includes(lowered)) return true;
			if (phoneCandidate.length >= 3 && client.phone?.includes(phoneCandidate)) return true;
			if (client.email?.toLowerCase().includes(lowered)) return true;
			return false;
		})
		.map(clientListRow);
}

export const getCounterSession = query({
	args: {},
	handler: async (ctx) => {
		const user = await getAuthUserOrNull(ctx);
		if (!user) return null;

		const role = await getRoleForUserId(ctx, user._id);
		if (role !== "admin" && role !== "staff") return null;

		if (role === "staff") {
			const staff = await getStaffProfileForUserId(ctx, user._id);
			if (!staff) {
				return {
					role,
					staff: null,
					onDutyStaff: [] as const,
				};
			}
			return {
				role,
				staff: {
					id: staff._id,
					name: staff.name,
					status: staff.status,
					onDuty: staff.status === "on-duty",
				},
				onDutyStaff: [] as const,
			};
		}

		const members = await ctx.db.query("staff").collect();
		const onDutyStaff = members
			.filter((member) => member.status === "on-duty")
			.map((member) => ({ id: member._id, name: member.name }))
			.sort((a, b) => a.name.localeCompare(b.name));

		return {
			role,
			staff: null,
			onDutyStaff,
		};
	},
});

export const searchClientsForCounter = query({
	args: {
		search: v.string(),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const term = args.search.trim();
		if (!term) return { clients: [] as const, shown: 0 };

		const phoneCandidate = normalizePhone(term);
		if (phoneCandidate.length >= 6) {
			const exact = await ctx.db
				.query("clients")
				.withIndex("by_phone", (q) => q.eq("phone", phoneCandidate))
				.first();
			if (exact) {
				return {
					clients: [
						{
							id: exact._id,
							name: exact.name,
							phone: exact.phone ?? null,
							email: exact.email ?? null,
							isWalkIn: exact.isWalkIn,
							hasAccount: Boolean(exact.userId),
						},
					],
					shown: 1,
				};
			}
		}

		const lowered = term.toLowerCase();
		const clients = await ctx.db.query("clients").order("desc").take(COUNTER_SEARCH_LIMIT);

		const matches = clients
			.filter((client) => {
				if (client.name.toLowerCase().includes(lowered)) return true;
				if (client.phone?.includes(phoneCandidate)) return true;
				if (client.email?.toLowerCase().includes(lowered)) return true;
				return false;
			})
			.slice(0, 25)
			.map((client) => ({
				id: client._id,
				name: client.name,
				phone: client.phone ?? null,
				email: client.email ?? null,
				isWalkIn: client.isWalkIn,
				hasAccount: Boolean(client.userId),
			}));

		return { clients: matches, shown: matches.length };
	},
});

export const listClientsForAdmin = query({
	args: {
		search: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const term = args.search?.trim() ?? "";
		const pool = await ctx.db.query("clients").order("desc").take(COUNTER_SEARCH_LIMIT);

		if (term.length >= 2) {
			const matches = filterClientsByTerm(pool, term).slice(0, ADMIN_CLIENT_LIST_LIMIT);
			return {
				clients: matches,
				shown: matches.length,
				totalInView: pool.length,
			};
		}

		const clients = pool.slice(0, ADMIN_CLIENT_LIST_LIMIT).map(clientListRow);
		return {
			clients,
			shown: clients.length,
			totalInView: pool.length,
		};
	},
});

export const getClientDetailForAdmin = query({
	args: {
		clientId: v.id("clients"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const client = await ctx.db.get(args.clientId);
		if (!client) return null;

		const orders = await ctx.db
			.query("orders")
			.withIndex("by_clientId", (q) => q.eq("clientId", args.clientId))
			.order("desc")
			.take(CLIENT_ORDERS_LIMIT);

		return {
			client: {
				id: client._id,
				name: client.name,
				phone: client.phone ?? null,
				email: client.email ?? null,
				pickupPoint: client.pickupPoint ?? null,
				deliveryAddress: client.deliveryAddress ?? null,
				isWalkIn: client.isWalkIn,
				hasAccount: Boolean(client.userId),
				createdAt: client.createdAt,
				updatedAt: client.updatedAt,
			},
			orders: orders.map((order) => ({
				id: order._id,
				orderNumber: order.orderNumber,
				status: order.status,
				createdAt: order.createdAt,
			})),
			orderCount: orders.length,
		};
	},
});

export const upsertWalkInClient = mutation({
	args: {
		name: v.string(),
		phone: v.optional(v.string()),
		email: v.optional(v.string()),
		pickupPoint: v.optional(v.string()),
		deliveryAddress: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const { clientId, created, client } = await findOrCreateWalkInClient(ctx, args);

		return {
			clientId,
			created,
			client: {
				id: client._id,
				name: client.name,
				phone: client.phone ?? null,
				email: client.email ?? null,
				isWalkIn: client.isWalkIn,
				hasAccount: Boolean(client.userId),
			},
		};
	},
});