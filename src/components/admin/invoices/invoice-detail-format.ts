import { format } from "date-fns"

export function formatInvoiceMoney(amount: number) {
	return amount.toLocaleString(undefined, {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})
}

export function formatInvoiceDate(ts: number) {
	return format(ts, "d MMMM yyyy")
}

export function formatInvoiceDateTime(ts: number) {
	return format(ts, "d MMM yyyy, HH:mm")
}