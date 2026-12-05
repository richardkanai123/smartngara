export const INVOICE_STATUS_LABEL: Record<string, string> = {
	pending: "Pending",
	partial: "Partially paid",
	paid: "Paid",
	cancelled: "Cancelled",
}

export const INVOICE_STATUS_CLASS: Record<string, string> = {
	pending: "text-status-idle",
	partial: "text-primary",
	paid: "text-status-working",
	cancelled: "text-status-down",
}

export const INVOICE_STATUS_SURFACE: Record<string, string> = {
	pending: "border-status-idle/25 bg-status-idle/10",
	partial: "border-primary/25 bg-primary/8",
	paid: "border-status-working/25 bg-status-working/10",
	cancelled: "border-status-down/25 bg-status-down/10",
}