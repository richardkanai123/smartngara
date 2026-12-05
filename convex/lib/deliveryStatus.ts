import type { Doc } from "../_generated/dataModel";

export const DELIVERY_STATUSES = [
	"pending",
	"picking-up",
	"at-shop",
	"delivering",
	"completed",
	"cancelled",
] as const satisfies readonly Doc<"deliveries">["status"][];

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export type DeliveryStatusCounts = Record<DeliveryStatus, number>;

export function emptyDeliveryStatusCounts(): DeliveryStatusCounts {
	return {
		pending: 0,
		"picking-up": 0,
		"at-shop": 0,
		delivering: 0,
		completed: 0,
		cancelled: 0,
	};
}

export function tallyDeliveryStatuses(
	deliveries: readonly { status: DeliveryStatus }[],
): DeliveryStatusCounts {
	const counts = emptyDeliveryStatusCounts();
	for (const delivery of deliveries) {
		counts[delivery.status] += 1;
	}
	return counts;
}

export function activeDeliveryTotal(counts: DeliveryStatusCounts): number {
	return (
		counts.pending +
		counts["picking-up"] +
		counts["at-shop"] +
		counts.delivering
	);
}