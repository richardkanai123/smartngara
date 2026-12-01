import Image from "next/image"
import { memo } from "react"

import { SummaryCard } from "./summary-card"
import type { OpsOverview } from "./types"

const ordersFigure = (
	<Image src="/orders.svg" alt="" width={56} height={56} unoptimized className="size-full" />
)

type OrdersSummaryCardProps = {
	orderCounts: OpsOverview["orderCounts"]
}

export const OrdersSummaryCard = memo(function OrdersSummaryCard({ orderCounts }: OrdersSummaryCardProps) {
	const outForDelivery = orderCounts["in-transit"] + orderCounts["on-delivery"]
	const activeOrders =
		orderCounts.pending +
		orderCounts.processing +
		orderCounts["ready-for-pickup"] +
		outForDelivery

	return (
		<SummaryCard
			href="/admin/orders"
			figure={ordersFigure}
			label="Active orders"
			value={activeOrders}
			caption="Not yet delivered"
			breakdown={[
				{ label: "In process", value: orderCounts.pending + orderCounts.processing },
				{ label: "Ready", value: orderCounts["ready-for-pickup"] },
				{ label: "Delivery", value: outForDelivery },
			]}
		/>
	)
})
