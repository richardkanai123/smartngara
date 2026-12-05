import { v } from "convex/values";
import type { GenericMutationCtx } from "convex/server";
import type { DataModel, Id } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import { orderItem } from "../orders";
import { requireRole } from "./authHelpers";
import {
	allocateOrderNumber,
	resolveOrderHandlerStaffId,
} from "./clientHelpers";
import {
	assertDispatchableCourier,
	initialOrderStatusForLogistics,
	insertDeliveryForOrder,
	logisticsKindNeedsPickup,
	logisticsKindValidator,
	resolveDeliveryAddresses,
	setCourierRouteStatus,
	type LogisticsKind,
} from "./deliveryHelpers";
import { activeOrderTotal, tallyOrderStatuses } from "./orderStatus";
import { getActiveInvoiceForOrder } from "./invoiceHelpers";

const ACTIVE_ORDER_STATUSES = new Set([
	"pending",
	"processing",
	"ready-for-pickup",
	"in-transit",
	"on-delivery",
]);

export async function assertRackAcceptsOrder(
	ctx: GenericMutationCtx<DataModel>,
	rackId: Id<"racks">,
) {
	const rack = await ctx.db.get(rackId);
	if (!rack) throw new Error("Rack not found");
	if (rack.status === "maintenance" || rack.status === "out-of-order") {
		throw new Error("This rack cannot accept orders right now");
	}
	if (rack.isReserved) {
		throw new Error("This rack is reserved");
	}

	const orders = await ctx.db
		.query("orders")
		.withIndex("by_rackId", (q) => q.eq("rackId", rackId))
		.collect();
	const activeOrderCount = orders.filter((o) =>
		ACTIVE_ORDER_STATUSES.has(o.status),
	).length;
	if (activeOrderCount >= rack.maxOrders) {
		throw new Error("This rack is at capacity");
	}
}

/** Removes rack staging on the order and recalculates rack capacity. */
export async function detachOrderFromStagingRack(
	ctx: GenericMutationCtx<DataModel>,
	orderId: Id<"orders">,
	order: { rackId?: Id<"racks"> },
) {
	if (!order.rackId) return { cleared: false as const };
	const previousRackId = order.rackId;
	const now = Date.now();
	await ctx.db.patch(orderId, {
		rackId: undefined,
		updatedAt: now,
	});
	await syncRackStatusAfterOrderChange(ctx, previousRackId);
	return { cleared: true as const, rackId: previousRackId };
}

export async function syncRackStatusAfterOrderChange(
	ctx: GenericMutationCtx<DataModel>,
	rackId: Id<"racks">,
) {
	const rack = await ctx.db.get(rackId);
	if (!rack) return;
	if (rack.status === "maintenance" || rack.status === "out-of-order") {
		return;
	}

	const orders = await ctx.db
		.query("orders")
		.withIndex("by_rackId", (q) => q.eq("rackId", rackId))
		.collect();
	const activeOrderCount = orders.filter((o) =>
		ACTIVE_ORDER_STATUSES.has(o.status),
	).length;

	let status: typeof rack.status = "available";
	if (activeOrderCount >= rack.maxOrders) {
		status = "full";
	} else if (activeOrderCount > 0) {
		status = "occupied";
	}

	if (status !== rack.status) {
		await ctx.db.patch(rackId, { status, updatedAt: Date.now() });
	}
}

const RECENT_ORDERS_LIMIT = 40;

export const getOrderDetailForAdmin = query({
	args: {
		orderId: v.id("orders"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const order = await ctx.db.get(args.orderId);
		if (!order) return null;

		const processedMachineIdList = order.processedMachineIds ?? [];

		const [client, staff, rack, machine, delivery, ...processedMachineDocs] =
			await Promise.all([
				ctx.db.get(order.clientId),
				ctx.db.get(order.handledByStaffId),
				order.rackId ? ctx.db.get(order.rackId) : null,
				order.machineId ? ctx.db.get(order.machineId) : null,
				order.deliveryId ? ctx.db.get(order.deliveryId) : null,
				...processedMachineIdList.map((id) => ctx.db.get(id)),
			]);

		const processedMachines = processedMachineIdList.flatMap((id, index) => {
			const doc = processedMachineDocs[index];
			if (!doc) return [];
			return [{ id: doc._id, title: doc.title }];
		});

		let pickupCourier: { id: Id<"couriers">; name: string } | null = null;
		let deliveryCourier: { id: Id<"couriers">; name: string } | null = null;

		if (delivery?.pickupCourierId) {
			const courier = await ctx.db.get(delivery.pickupCourierId);
			if (courier) {
				pickupCourier = { id: courier._id, name: courier.name };
			}
		}
		if (delivery?.deliveryCourierId) {
			const courier = await ctx.db.get(delivery.deliveryCourierId);
			if (courier) {
				deliveryCourier = { id: courier._id, name: courier.name };
			}
		}

		const activeInvoice = await getActiveInvoiceForOrder(ctx, order._id);

		return {
			id: order._id,
			orderNumber: order.orderNumber,
			status: order.status,
			items: order.items,
			requiresLogistics: order.requiresLogistics,
			ironing: order.ironing,
			instructions: order.instructions ?? null,
			ironingFee: order.ironingFee ?? null,
			orderFee: order.orderFee ?? null,
			weight: order.weight ?? null,
			createdAt: order.createdAt,
			updatedAt: order.updatedAt,
			completedAt: order.completedAt ?? null,
			cancelledAt: order.cancelledAt ?? null,
			cancelledReason: order.cancelledReason ?? null,
			client: client
				? {
					id: client._id,
					name: client.name,
					phone: client.phone ?? null,
					email: client.email ?? null,
					isWalkIn: client.isWalkIn,
				}
				: null,
			staff: staff
				? {
					id: staff._id,
					name: staff.name,
				}
				: null,
			rack: rack
				? {
					id: rack._id,
					label: rack.label,
					location: rack.location,
				}
				: null,
			machine: machine
				? {
					id: machine._id,
					title: machine.title,
					status: machine.status,
				}
				: null,
			processedMachines,
			delivery: delivery
				? {
					id: delivery._id,
					status: delivery.status,
					kind: delivery.kind,
					pickupCourier,
					deliveryCourier,
					pickupAddress: delivery.pickupAddress ?? null,
					deliveryAddress: delivery.deliveryAddress ?? null,
					pickupFee: delivery.pickupFee ?? null,
					deliveryFee: delivery.deliveryFee ?? null,
				}
				: null,
			invoice: activeInvoice
				? {
					id: activeInvoice._id,
					invoiceNumber: activeInvoice.invoiceNumber,
					status: activeInvoice.status,
					notes: activeInvoice.notes ?? null,
					lineItems: activeInvoice.lineItems,
					processingFee: activeInvoice.processingFee,
					ironingFee: activeInvoice.ironingFee,
					pickupFee: activeInvoice.pickupFee,
					deliveryFee: activeInvoice.deliveryFee,
					itemsSubtotal: activeInvoice.itemsSubtotal,
					totalAmount: activeInvoice.totalAmount,
					amountDue: activeInvoice.amountDue,
					createdAt: activeInvoice.createdAt,
				}
				: null,
		};
	},
});

export const listRecentOrdersForCounter = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, ["admin", "staff"]);

		const orders = await ctx.db
			.query("orders")
			.withIndex("by_createdAt")
			.order("desc")
			.take(RECENT_ORDERS_LIMIT);

		const rows = await Promise.all(
			orders.map(async (order) => {
				const client = await ctx.db.get(order.clientId);
				const staff = await ctx.db.get(order.handledByStaffId);
				return {
					id: order._id,
					orderNumber: order.orderNumber,
					status: order.status,
					clientName: client?.name ?? "Unknown client",
					clientIsWalkIn: client?.isWalkIn ?? false,
					staffName: staff?.name ?? "Unknown",
					itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
					createdAt: order.createdAt,
				};
			}),
		);

		return { orders: rows, shown: rows.length };
	},
});

const ORDERS_TABLE_LIMIT = 100;

export const getOrdersOverviewForAdmin = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, ["admin", "staff"]);

		const allOrders = await ctx.db
			.query("orders")
			.withIndex("by_createdAt")
			.order("desc")
			.collect();

		const counts = tallyOrderStatuses(allOrders);
		const activeTotal = activeOrderTotal(counts);

		const slice = allOrders.slice(0, ORDERS_TABLE_LIMIT);

		const orders = await Promise.all(
			slice.map(async (order) => {
				const client = await ctx.db.get(order.clientId);
				const staff = await ctx.db.get(order.handledByStaffId);
				return {
					id: order._id,
					orderNumber: order.orderNumber,
					status: order.status,
					clientName: client?.name ?? "Unknown client",
					clientIsWalkIn: client?.isWalkIn ?? false,
					staffName: staff?.name ?? "Unknown",
					itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
					createdAt: order.createdAt,
				};
			}),
		);

		return {
			counts,
			activeTotal,
			totalOrders: allOrders.length,
			shown: orders.length,
			orders,
		};
	},
});

export const assignOrderToRack = mutation({
	args: {
		orderId: v.id("orders"),
		rackId: v.id("racks"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const order = await ctx.db.get(args.orderId);
		if (!order) throw new Error("Order not found");
		if (order.status === "cancelled" || order.status === "delivered") {
			throw new Error("Cannot change rack on a closed order");
		}
		if (order.machineId) {
			throw new Error("Release the machine before changing the staging rack");
		}

		if (order.rackId === args.rackId) {
			const rack = await ctx.db.get(args.rackId);
			return {
				orderId: args.orderId,
				rackId: args.rackId,
				rackLabel: rack?.label ?? "",
			};
		}

		const previousRackId = order.rackId;
		await assertRackAcceptsOrder(ctx, args.rackId);

		const now = Date.now();
		await ctx.db.patch(args.orderId, {
			rackId: args.rackId,
			updatedAt: now,
		});

		if (previousRackId && previousRackId !== args.rackId) {
			await syncRackStatusAfterOrderChange(ctx, previousRackId);
		}
		await syncRackStatusAfterOrderChange(ctx, args.rackId);

		const rack = await ctx.db.get(args.rackId);
		return {
			orderId: args.orderId,
			rackId: args.rackId,
			rackLabel: rack?.label ?? "",
		};
	},
});

export const clearOrderRack = mutation({
	args: {
		orderId: v.id("orders"),
	},
	handler: async (ctx, args) => {
		await requireRole(ctx, ["admin", "staff"]);

		const order = await ctx.db.get(args.orderId);
		if (!order) throw new Error("Order not found");
		if (order.status === "cancelled" || order.status === "delivered") {
			throw new Error("Cannot change rack on a closed order");
		}
		if (order.machineId) {
			throw new Error("Release the machine before removing the staging rack");
		}
		return await detachOrderFromStagingRack(ctx, args.orderId, order);
	},
});

export const createCounterOrder = mutation({
	args: {
		clientId: v.id("clients"),
		handledByStaffId: v.optional(v.id("staff")),
		items: v.array(orderItem),
		requiresLogistics: v.boolean(),
		logisticsKind: v.optional(logisticsKindValidator),
		pickupCourierId: v.optional(v.id("couriers")),
		deliveryAddress: v.optional(v.string()),
		ironing: v.boolean(),
		rackId: v.optional(v.id("racks")),
		instructions: v.optional(v.string()),
		ironingFee: v.optional(v.number()),
		orderFee: v.optional(v.number()),
		weight: v.optional(v.number()),
	},
	handler: async (ctx, args) => {
		const { user, role } = await requireRole(ctx, ["admin", "staff"]);

		const client = await ctx.db.get(args.clientId);
		if (!client) throw new Error("Client not found");

		if (args.items.length === 0) {
			throw new Error("Add at least one line item");
		}

		for (const item of args.items) {
			const name = item.name.trim();
			if (!name) throw new Error("Each item needs a name");
			if (!Number.isFinite(item.quantity) || item.quantity < 1) {
				throw new Error("Item quantity must be at least 1");
			}
		}

		const handledByStaffId = await resolveOrderHandlerStaffId(
			ctx,
			user,
			role,
			args.handledByStaffId,
		);

		let logisticsKind: LogisticsKind | undefined;
		let pickupCourierId: Id<"couriers"> | undefined;

		if (args.requiresLogistics) {
			if (!args.logisticsKind) {
				throw new Error("Choose a logistics type for this order");
			}
			logisticsKind = args.logisticsKind;
			const needsPickup = logisticsKindNeedsPickup(logisticsKind);

			if (needsPickup) {
				if (!args.pickupCourierId) {
					throw new Error("Pickup courier is required for this logistics type");
				}
				pickupCourierId = args.pickupCourierId;
				await assertDispatchableCourier(ctx, pickupCourierId);
			} else if (args.pickupCourierId) {
				throw new Error("Pickup courier is not used for delivery-only orders");
			}
		} else if (args.logisticsKind || args.pickupCourierId || args.deliveryAddress) {
			throw new Error("Logistics fields require delivery pickup to be enabled");
		}

		if (args.rackId) {
			await assertRackAcceptsOrder(ctx, args.rackId);
		}

		const now = Date.now();
		const orderNumber = await allocateOrderNumber(ctx);

		const items = args.items.map((item) => ({
			name: item.name.trim(),
			quantity: Math.floor(item.quantity),
			unitPrice: item.unitPrice,
			notes: item.notes?.trim() || undefined,
		}));

		const orderStatus =
			args.requiresLogistics && logisticsKind
				? initialOrderStatusForLogistics(logisticsKind, pickupCourierId !== undefined)
				: "pending";

		const orderId = await ctx.db.insert("orders", {
			clientId: args.clientId,
			handledByStaffId,
			orderNumber,
			rackId: args.rackId,
			status: orderStatus,
			items,
			requiresLogistics: args.requiresLogistics,
			ironing: args.ironing,
			instructions: args.instructions?.trim() || undefined,
			ironingFee: args.ironingFee,
			orderFee: args.orderFee,
			weight: args.weight,
			createdAt: now,
			updatedAt: now,
		});

		let deliveryId: Id<"deliveries"> | undefined;

		if (args.requiresLogistics && logisticsKind) {
			const addresses = resolveDeliveryAddresses(client, args.deliveryAddress);
			deliveryId = await insertDeliveryForOrder(ctx, {
				orderId,
				kind: logisticsKind,
				pickupCourierId,
				...addresses,
			});
			await ctx.db.patch(orderId, { deliveryId, updatedAt: now });
			if (pickupCourierId) {
				await setCourierRouteStatus(ctx, pickupCourierId, "pickup");
			}
		}

		if (args.rackId) {
			await syncRackStatusAfterOrderChange(ctx, args.rackId);
		}

		return {
			orderId,
			orderNumber,
			clientId: args.clientId,
			clientName: client.name,
			status: orderStatus,
			deliveryId,
		};
	},
});