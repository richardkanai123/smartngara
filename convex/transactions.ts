import { defineTable } from "convex/server";
import { v } from "convex/values";

export const transactions = defineTable({
	invoiceId: v.id("invoices"),
	orderId: v.id("orders"),
	amount: v.number(),
	paymentMethod: v.union(v.literal("cash"), v.literal("mpesa")),
	referenceId: v.optional(v.string()),
	status: v.union(
		v.literal("pending"),
		v.literal("confirmed"),
		v.literal("rejected"),
		v.literal("failed"),
	),
	recordedByStaffId: v.id("staff"),
	recordedAt: v.number(),
	notes: v.optional(v.string()),
	createdAt: v.number(),
	updatedAt: v.number(),
})
	.index("by_invoiceId", ["invoiceId"])
	.index("by_orderId", ["orderId"])
	.index("by_referenceId", ["referenceId"])
	.index("by_status", ["status"]);
