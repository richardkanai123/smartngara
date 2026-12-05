import { memo } from "react"

import { SummaryCard } from "./summary-card"
import type { OpsOverview } from "./types"

type MachinesSummaryCardProps = {
	machineCount: number
	machineCounts: OpsOverview["machineCounts"]
}

export const MachinesSummaryCard = memo(function MachinesSummaryCard({
	machineCount,
	machineCounts,
}: MachinesSummaryCardProps) {
	const running = machineCounts.working

	return (
		<SummaryCard
			href="/admin/machines"
			label="Machines"
			value={machineCount}
			caption={running > 0 ? `${running} running now` : "Fleet on file"}
		/>
	)
})