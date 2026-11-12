export type StatusTone = "working" | "idle" | "down" | "route" | "off"

export type MachineStatus = "idle" | "working" | "unavailable"
export type StaffStatus = "on-duty" | "off-duty"
export type CourierStatus = "available" | "in-transit" | "on-delivery" | "off-duty"

export const TONE_TEXT: Record<StatusTone, string> = {
	working: "text-status-working",
	idle: "text-status-idle",
	down: "text-status-down",
	route: "text-primary",
	off: "text-muted-foreground",
}

export const TONE_BG: Record<StatusTone, string> = {
	working: "bg-status-working",
	idle: "bg-status-idle",
	down: "bg-status-down",
	route: "bg-primary",
	off: "bg-muted-foreground/40",
}

export const TONE_VAR: Record<StatusTone, string> = {
	working: "var(--status-working)",
	idle: "var(--status-idle)",
	down: "var(--status-down)",
	route: "var(--primary)",
	off: "var(--muted-foreground)",
}

export const MACHINE_STATUS: Record<MachineStatus, { label: string; tone: StatusTone }> = {
	working: { label: "Running", tone: "working" },
	idle: { label: "Idle", tone: "idle" },
	unavailable: { label: "Out of order", tone: "down" },
}

export const STAFF_STATUS: Record<StaffStatus, { label: string; tone: StatusTone }> = {
	"on-duty": { label: "On duty", tone: "working" },
	"off-duty": { label: "Off duty", tone: "off" },
}

export const COURIER_STATUS: Record<CourierStatus, { label: string; tone: StatusTone }> = {
	available: { label: "Available", tone: "working" },
	"in-transit": { label: "In transit", tone: "route" },
	"on-delivery": { label: "Delivering", tone: "route" },
	"off-duty": { label: "Off duty", tone: "off" },
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
	pending: "Received",
	processing: "Processing",
	"ready-for-pickup": "Ready for pickup",
	"in-transit": "In transit",
	"on-delivery": "Out for delivery",
	delivered: "Delivered",
	cancelled: "Cancelled",
}
