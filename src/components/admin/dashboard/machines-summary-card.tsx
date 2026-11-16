import { memo } from "react"

import { MachineFigure } from "../art/machine-figure"
import { SummaryCard } from "./summary-card"
import type { OpsOverview } from "./types"

const machineFigure = <MachineFigure />

type MachinesSummaryCardProps = {
	machineCount: number
	machineCounts: OpsOverview["machineCounts"]
}

export const MachinesSummaryCard = memo(function MachinesSummaryCard({
	machineCount,
	machineCounts,
}: MachinesSummaryCardProps) {
	return (
		<SummaryCard
			href="/admin/machines"
			figure={machineFigure}
			label="Machines"
			value={machineCount}
			caption="In the fleet"
			breakdown={[
				{ label: "Running", value: machineCounts.working, tone: "working" },
				{ label: "Idle", value: machineCounts.idle, tone: "idle" },
				{ label: "Out of order", value: machineCounts.unavailable, tone: "down" },
			]}
		/>
	)
})
