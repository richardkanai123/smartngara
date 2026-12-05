"use client"

import { CircleDashed, Prohibit, Pulse, WashingMachine } from "@phosphor-icons/react"
import { memo, type ReactNode } from "react"

import { panelClass } from "@/components/admin/dashboard/panel"
import { cn } from "@/lib/utils"

import type { MachineFleetStatusCounts } from "./types"

type MachinesPageSummaryProps = {
	totalMachines: number
	counts: MachineFleetStatusCounts
}

function StatTile({
	icon,
	label,
	value,
	hint,
}: {
	icon: ReactNode
	label: string
	value: number
	hint: string
}) {
	return (
		<section
			className={cn(
				panelClass,
				"flex flex-col gap-3 p-4 transition-[transform,box-shadow] duration-200 ease-out motion-reduce:transition-none hover:-translate-y-0.5 hover:shadow-sm",
			)}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="text-xs font-medium text-muted-foreground">{label}</p>
					<p className="mt-0.5 text-3xl font-semibold leading-none tracking-tight tabular-nums">
						{value}
					</p>
					<p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p>
				</div>
				<div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
					{icon}
				</div>
			</div>
		</section>
	)
}

export const MachinesPageSummary = memo(function MachinesPageSummary({
	totalMachines,
	counts,
}: MachinesPageSummaryProps) {
	return (
		<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
			<StatTile
				icon={<WashingMachine aria-hidden className="size-5" />}
				label="Fleet"
				value={totalMachines}
				hint="Registered washers and dryers"
			/>
			<StatTile
				icon={<Pulse aria-hidden className="size-5" />}
				label="Running"
				value={counts.working}
				hint="Machines with an active order"
			/>
			<StatTile
				icon={<CircleDashed aria-hidden className="size-5" />}
				label="Idle"
				value={counts.idle}
				hint="Ready for the next load"
			/>
			<StatTile
				icon={<Prohibit aria-hidden className="size-5" />}
				label="Out of order"
				value={counts.unavailable}
				hint="Unavailable until cleared"
			/>
		</div>
	)
})