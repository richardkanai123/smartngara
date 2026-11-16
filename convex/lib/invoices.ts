import { query } from "../_generated/server";
import { requireRole } from "./authHelpers";

const INVOICE_LIST_LIMIT = 100;

export const listInvoicesForAdmin = query({
	args: {},
	handler: async (ctx) => {
		await requireRole(ctx, "admin");

		const invoices = await ctx.db.query("invoices").order("desc").take(INVOICE_LIST_LIMIT);

		const rows = await Promise.all(
			invoices.map(async (invoice) => {
				const client = await ctx.db.get(invoice.clientId);
				return {
					id: invoice._id,
					invoiceNumber: invoice.invoiceNumber,
					status: invoice.status,
					totalAmount: invoice.totalAmount,
					amountDue: invoice.amountDue,
					clientName: client?.name ?? "Unknown client",
					createdAt: invoice.createdAt,
					paidAt: invoice.paidAt ?? null,
				};
			}),
		);

		const counts = {
			draft: 0,
			pending: 0,
			partial: 0,
			paid: 0,
			cancelled: 0,
		} as Record<(typeof rows)[0]["status"], number>;

		for (const row of rows) {
			counts[row.status] += 1;
		}

		const outstanding = rows
			.filter((row) => row.status === "pending" || row.status === "partial")
			.reduce((sum, row) => sum + row.amountDue, 0);

		return {
			invoices: rows,
			counts,
			shown: rows.length,
			outstanding,
		};
	},
});