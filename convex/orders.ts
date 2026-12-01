import { defineTable } from "convex/server";
import { v } from "convex/values";

export const orderItem = v.object({
	name: v.string(),
	quantity: v.number(),
	unitPrice: v.optional(v.number()),
	notes: v.optional(v.string()),
});

export const orders = defineTable({
	clientId: v.id("clients"),
	handledByStaffId: v.id("staff"),
	orderNumber: v.string(),
	rackId: v.optional(v.id("racks")),
	machineId: v.optional(v.id("machines")),
	processedMachineIds: v.optional(v.array(v.id("machines"))),
	status: v.union(
		v.literal("pending"),
		v.literal("processing"),
		v.literal("ready-for-pickup"),
		v.literal("in-transit"),
		v.literal("on-delivery"),
		v.literal("delivered"),
		v.literal("cancelled"),
	),
	items: v.array(orderItem),
	requiresLogistics: v.boolean(),
	deliveryId: v.optional(v.id("deliveries")),
	instructions: v.optional(v.string()),
	ironing: v.boolean(),
	ironingFee: v.optional(v.number()),
	orderFee: v.optional(v.number()),
	createdAt: v.number(),
	updatedAt: v.number(),
	completedAt: v.optional(v.number()),
	cancelledAt: v.optional(v.number()),
	cancelledByStaffId: v.optional(v.id("staff")),
	cancelledReason: v.optional(v.string()),
	weight: v.optional(v.number())
})
	.index("by_clientId", ["clientId"])
	.index("by_handledByStaffId", ["handledByStaffId"])
	.index("by_status", ["status"])
	.index("by_clientId_status", ["clientId", "status"])
	.index("by_rackId", ["rackId"])
	.index("by_machineId", ["machineId"])
	.index("by_orderNumber", ["orderNumber"])
	.index("by_createdAt", ["createdAt"]);
