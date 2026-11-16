import { memo } from "react"

import { PersonFigure } from "../art/person-art"
import { SummaryCard } from "./summary-card"
import type { StaffRow } from "./types"

const staffFigure = <PersonFigure kind="staff" />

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
			figure={staffFigure}
			label="Staff"
			value={onDuty}
			caption="On duty now"
			breakdown={[
				{ label: "On duty", value: onDuty },
				{ label: "Off duty", value: staff.length - onDuty },
				{ label: "Roster", value: staff.length },
			]}
		/>
	)
})
