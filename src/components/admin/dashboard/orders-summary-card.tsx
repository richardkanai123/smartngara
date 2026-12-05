import { memo } from "react"

import { activeOrderCount } from "./ops-metrics"
import { SummaryCard } from "./summary-card"
import type { OpsOverview } from "./types"

type OrdersSummaryCardProps = {
	orderCounts: OpsOverview["orderCounts"]
}

export const OrdersSummaryCard = memo(function OrdersSummaryCard({ orderCounts }: OrdersSummaryCardProps) {
	const activeOrders = activeOrderCount(orderCounts)

	return (
		<SummaryCard
			href="/admin/orders"
			label="Active orders"
			value={activeOrders}
			caption="In pipeline"
		/>
	)
})