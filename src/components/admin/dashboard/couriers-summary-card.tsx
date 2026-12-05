import { memo } from "react"

import { SummaryCard } from "./summary-card"
import type { CourierRow } from "./types"

type CouriersSummaryCardProps = {
	couriers: CourierRow[]
}

export const CouriersSummaryCard = memo(function CouriersSummaryCard({ couriers }: CouriersSummaryCardProps) {
	let onRoute = 0
	for (const courier of couriers) {
		if (courier.status === "in-transit" || courier.status === "on-delivery") onRoute += 1
	}

	return (
		<SummaryCard
			href="/admin/couriers"
			label="Couriers on route"
			value={onRoute}
			caption={`${couriers.length} on roster`}
		/>
	)
})