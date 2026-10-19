import { defineTable } from "convex/server";
import { v } from "convex/values";

export const invoices = defineTable({
	orderId: v.id("orders"),
	clientId: v.id("clients"),
	deliveryId: v.optional(v.id("deliveries")),
	subtotal: v.number(),
	ironingFee: v.number(),
	deliveryFee: v.number(),
	totalAmount: v.number(),
	amountDue: v.number(),
	status: v.union(
		v.literal("draft"),
		v.literal("pending"),
		v.literal("partial"),
		v.literal("paid"),
		v.literal("cancelled"),
	),
	invoiceNumber: v.string(),
	issuedByStaffId: v.id("staff"),
	createdAt: v.number(),
	updatedAt: v.number(),
	paidAt: v.optional(v.number()),
	cancelledAt: v.optional(v.number()),
})
	.index("by_orderId", ["orderId"])
	.index("by_clientId", ["clientId"])
	.index("by_status", ["status"])
	.index("by_invoiceNumber", ["invoiceNumber"]);
