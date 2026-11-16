import { CouriersSummaryCard } from "./couriers-summary-card"
import { MachinesSummaryCard } from "./machines-summary-card"
import { OrdersSummaryCard } from "./orders-summary-card"
import { StaffSummaryCard } from "./staff-summary-card"
import type { OpsOverview } from "./types"

export function SummaryCards({ data }: { data: OpsOverview }) {
	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<MachinesSummaryCard machineCount={data.machines.length} machineCounts={data.machineCounts} />
			<OrdersSummaryCard orderCounts={data.orderCounts} />
			<StaffSummaryCard staff={data.staff} />
			<CouriersSummaryCard couriers={data.couriers} />
		</div>
	)
}
