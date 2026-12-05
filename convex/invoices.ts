import { defineTable } from "convex/server";
import { v } from "convex/values";

export const invoiceLineItem = v.object({
	name: v.string(),
	quantity: v.number(),
	unitPrice: v.number(),
	lineTotal: v.number(),
	notes: v.optional(v.string()),
});

export const invoices = defineTable({
	orderId: v.id("orders"),
	clientId: v.id("clients"),
	deliveryId: v.optional(v.id("deliveries")),
	lineItems: v.array(invoiceLineItem),
	processingFee: v.number(),
	ironingFee: v.number(),
	pickupFee: v.number(),
	deliveryFee: v.number(),
	itemsSubtotal: v.number(),
	totalAmount: v.number(),
	amountDue: v.number(),
	status: v.union(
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
	notes: v.optional(v.string()),
})
	.index("by_orderId", ["orderId"])
	.index("by_clientId", ["clientId"])
	.index("by_status", ["status"])
	.index("by_invoiceNumber", ["invoiceNumber"]);