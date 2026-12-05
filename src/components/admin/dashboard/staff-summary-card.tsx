import { memo } from "react"

import { SummaryCard } from "./summary-card"
import type { StaffRow } from "./types"

type StaffSummaryCardProps = {
	staff: StaffRow[]
}

export const StaffSummaryCard = memo(function StaffSummaryCard({ staff }: StaffSummaryCardProps) {
	let onDuty = 0
	for (const member of staff) {
		if (member.status === "on-duty") onDuty += 1
	}

	return (
		<SummaryCard
			href="/admin/staff"
			label="Staff on duty"
			value={onDuty}
			caption={`${staff.length} on roster`}
		/>
	)
})