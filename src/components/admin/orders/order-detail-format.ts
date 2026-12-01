import { format } from "date-fns"

export function formatOrderMoney(amount: number | null) {
	if (amount === null) return null
	return amount.toLocaleString(undefined, {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	})
}

export function formatOrderWhen(ts: number) {
	return format(ts, "d MMM yyyy, HH:mm")
}