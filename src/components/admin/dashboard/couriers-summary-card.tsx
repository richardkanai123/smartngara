import { memo } from "react"

import { PersonFigure } from "../art/person-art"
import { SummaryCard } from "./summary-card"
import type { CourierRow } from "./types"

const courierFigure = <PersonFigure kind="courier" />

type CouriersSummaryCardProps = {
	couriers: CourierRow[]
}

export const CouriersSummaryCard = memo(function CouriersSummaryCard({ couriers }: CouriersSummaryCardProps) {
	let available = 0
	let onRoute = 0
	let offDuty = 0
	for (const courier of couriers) {
		switch (courier.status) {
			case "available":
				available += 1
				break
			case "in-transit":
			case "on-delivery":
				onRoute += 1
				break
			case "off-duty":
				offDuty += 1
				break
		}
	}

	return (
		<SummaryCard
			href="/admin/couriers"
			figure={courierFigure}
			label="Couriers"
			value={couriers.length - offDuty}
			caption="On duty now"
			breakdown={[
				{ label: "Available", value: available },
				{ label: "On route", value: onRoute },
				{ label: "Off duty", value: offDuty },
			]}
		/>
	)
})
