import type { Doc } from "@convex/_generated/dataModel"

export type StatusTone = "working" | "idle" | "down" | "route" | "off"

export type MachineStatus = "idle" | "working" | "unavailable"
export type RackStatus =
	| "available"
	| "occupied"
	| "maintenance"
	| "out-of-order"
	| "full"
export type RackSize = "small" | "medium" | "large"
export type StaffStatus = "on-duty" | "off-duty" | "suspended" | "on-rest"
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

export const RACK_STATUS: Record<RackStatus, { label: string; tone: StatusTone }> = {
	available: { label: "Available", tone: "working" },
	occupied: { label: "Occupied", tone: "route" },
	maintenance: { label: "Maintenance", tone: "idle" },
	"out-of-order": { label: "Out of order", tone: "down" },
	full: { label: "Full", tone: "off" },
}

export const RACK_SIZE_LABEL: Record<RackSize, string> = {
	small: "Small",
	medium: "Medium",
	large: "Large",
}

export const RACK_SIZE_COMPACT: Record<RackSize, string> = {
	small: "S-small",
	medium: "M-medium",
	large: "L-large",
}

export const STAFF_STATUS: Record<StaffStatus, { label: string; tone: StatusTone }> = {
	"on-duty": { label: "On duty", tone: "working" },
	"off-duty": { label: "Off duty", tone: "off" },
	"on-rest": { label: "On rest", tone: "idle" },
	suspended: { label: "Suspended", tone: "down" },
}

export const STAFF_ADMIN_STATUS: StaffStatus[] = [
	"on-duty",
	"off-duty",
	"on-rest",
	"suspended",
]

export const COURIER_STATUS: Record<CourierStatus, { label: string; tone: StatusTone }> = {
	available: { label: "Available", tone: "working" },
	"in-transit": { label: "In transit", tone: "route" },
	"on-delivery": { label: "Delivering", tone: "route" },
	"off-duty": { label: "Off duty", tone: "off" },
}

export type InviteStatus = "pending" | "accepted" | "revoked" | "expired"

export const INVITE_STATUS: Record<
	InviteStatus,
	{ label: string; tone: StatusTone; variant?: "destructive" }
> = {
	pending: { label: "Pending", tone: "idle" },
	accepted: { label: "Accepted", tone: "working" },
	revoked: { label: "Revoked", tone: "down", variant: "destructive" },
	expired: { label: "Expired", tone: "off" },
}

export type OrderStatus = Doc<"orders">["status"]

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
	pending: "Received",
	processing: "Processing",
	"ready-for-pickup": "Ready for pickup",
	"in-transit": "In transit",
	"on-delivery": "Out for delivery",
	delivered: "Delivered",
	cancelled: "Cancelled",
}

export const ORDER_STATUS_CLASS: Record<OrderStatus, string> = {
	pending: "text-status-idle",
	processing: "text-primary",
	"ready-for-pickup": "text-status-working",
	"in-transit": "text-primary",
	"on-delivery": "text-primary",
	delivered: "text-status-working",
	cancelled: "text-status-down",
}

/** Muted surface behind order status pills — semantic tint, not loud fills. */
export const ORDER_STATUS_SURFACE: Record<OrderStatus, string> = {
	pending: "border-border bg-muted/40",
	processing: "border-primary/15 bg-primary/5",
	"ready-for-pickup": "border-status-working/20 bg-status-working/8",
	"in-transit": "border-primary/15 bg-primary/5",
	"on-delivery": "border-primary/15 bg-primary/5",
	delivered: "border-status-working/20 bg-status-working/8",
	cancelled: "border-destructive/20 bg-destructive/5",
}

export const ORDER_PIPELINE_RANK: Record<OrderStatus, number> = {
	pending: 0,
	"in-transit": 1,
	processing: 2,
	"ready-for-pickup": 3,
	"on-delivery": 4,
	delivered: 5,
	cancelled: 6,
}

export type DeliveryStatus = Doc<"deliveries">["status"]
export type DeliveryKind = Doc<"deliveries">["kind"]

export const DELIVERY_KIND_LABEL: Record<DeliveryKind, string> = {
	"pickup-only": "Pickup only",
	"delivery-only": "Delivery only",
	"round-trip": "Round trip",
}

export const DELIVERY_STATUS_LABEL: Record<DeliveryStatus, string> = {
	pending: "Pending dispatch",
	"picking-up": "Picking up",
	"at-shop": "At shop",
	delivering: "Out for delivery",
	completed: "Completed",
	cancelled: "Cancelled",
}

export const DELIVERY_STATUS_CLASS: Record<DeliveryStatus, string> = {
	pending: "text-status-idle",
	"picking-up": "text-primary",
	"at-shop": "text-status-working",
	delivering: "text-primary",
	completed: "text-status-working",
	cancelled: "text-status-down",
}

export const DELIVERY_STATUS_SURFACE: Record<DeliveryStatus, string> = {
	pending: "border-border bg-muted/40",
	"picking-up": "border-primary/15 bg-primary/5",
	"at-shop": "border-status-working/20 bg-status-working/8",
	delivering: "border-primary/15 bg-primary/5",
	completed: "border-status-working/20 bg-status-working/8",
	cancelled: "border-destructive/20 bg-destructive/5",
}

export const DELIVERY_PIPELINE_RANK: Record<DeliveryStatus, number> = {
	pending: 0,
	"picking-up": 1,
	"at-shop": 2,
	delivering: 3,
	completed: 4,
	cancelled: 5,
}
