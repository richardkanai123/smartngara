import type { OpsOverview } from "./types"

type OrderCountSnapshot = OpsOverview["orderCounts"]

export function activeOrderCount(counts: OrderCountSnapshot) {
	const outForDelivery = counts["in-transit"] + counts["on-delivery"]
	return (
		counts.pending +
		counts.processing +
		counts["ready-for-pickup"] +
		outForDelivery
	)
}

export function formatShopFloorSubtitle(data: OpsOverview) {
	const active = activeOrderCount(data.orderCounts)
	const running = data.machineCounts.working
	const machineLabel = running === 1 ? "machine" : "machines"
	return `${active} orders in pipeline · ${running} ${machineLabel} running`
}