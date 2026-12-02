import type { OrderDetailForAdmin } from "./types"

export const DELIVERY_KIND_LABEL: Record<
	NonNullable<OrderDetailForAdmin["delivery"]>["kind"],
	string
> = {
	"pickup-only": "Pickup only",
	"delivery-only": "Delivery only",
	"round-trip": "Round trip",
}

export type OrderNextActionKind =
	| "arrived"
	| "unassign-machine"
	| "stage-rack"
	| "ready"
	| "assign-delivery"
	| "complete"

export type OrderNextAction = {
	kind: OrderNextActionKind
	label: string
	hint: string
}

export function needsReturnDelivery(
	kind: NonNullable<OrderDetailForAdmin["delivery"]>["kind"],
): boolean {
	return kind === "delivery-only" || kind === "round-trip"
}

export function needsPickupLeg(
	kind: NonNullable<OrderDetailForAdmin["delivery"]>["kind"],
): boolean {
	return kind === "pickup-only" || kind === "round-trip"
}

function needsReturnDeliveryForOrder(order: OrderDetailForAdmin): boolean {
	const kind = order.delivery?.kind
	return Boolean(kind && needsReturnDelivery(kind))
}

export function resolveOrderNextAction(order: OrderDetailForAdmin): OrderNextAction | null {
	if (order.status === "cancelled" || order.status === "delivered") return null

	if (order.status === "in-transit" && order.requiresLogistics) {
		return {
			kind: "arrived",
			label: "Confirm at shop",
			hint: "Laundry has arrived. Move it into production when ready.",
		}
	}

	if (order.status === "processing") {
		const needsDelivery = needsReturnDeliveryForOrder(order);
		const label = needsDelivery ? "Mark ready for delivery" : "Mark ready for pickup";

		const parts = ["Marks the order ready for handoff."];
		if (order.machine) {
			parts.unshift(`Releases ${order.machine.title} on the machine.`);
		}
		if (order.rack) {
			parts.push(
				`Laundry stays on staging rack ${order.rack.label} until customer pickup or delivery dispatch.`,
			);
		} else if (needsDelivery) {
			parts.push("Stage on a rack before dispatch if needed.");
		}
		if (needsDelivery) {
			parts.push(
				"Next, assign a delivery courier; the rack slot frees when the courier leaves with the order.",
			);
		} else if (order.rack) {
			parts.push("The rack slot frees when the customer collects.");
		}

		return {
			kind: "ready",
			label,
			hint: parts.join(" "),
		}
	}

	if (order.status === "ready-for-pickup") {
		if (needsReturnDeliveryForOrder(order) && !order.delivery?.deliveryCourier) {
			return {
				kind: "assign-delivery",
				label: "Dispatch courier",
				hint: order.rack
					? `Courier picks up from ${order.rack.label}; the staging slot frees when they leave the shop.`
					: "Assign a courier to return clean laundry to the customer.",
			}
		}

		const logisticsHandoff =
			order.requiresLogistics && order.delivery?.kind === "pickup-only"
		const counterHandoff = !order.requiresLogistics
		if (logisticsHandoff || counterHandoff) {
			return {
				kind: "complete",
				label: order.requiresLogistics ? "Confirm picked up" : "Confirm handoff",
				hint: order.requiresLogistics
					? "Customer collected from the staging rack."
					: "Customer collected their order.",
			}
		}
	}

	if (order.status === "on-delivery") {
		return {
			kind: "complete",
			label: "Confirm delivered",
			hint: "Courier has handed off clean laundry to the customer.",
		}
	}

	return null
}