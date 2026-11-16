"use client"

import { cn } from "@/lib/utils"

import { MachineFigure } from "@/components/admin/art/machine-figure"
import { MACHINE_STATUS, type MachineStatus, TONE_BG, TONE_TEXT } from "@/components/admin/status"
import { PanelEmpty } from "@/components/admin/dashboard/panel"

export type FleetGridMachine = {
	id: string
	title: string
	status: MachineStatus
}

const STATUS_ORDER: Record<MachineStatus, number> = { unavailable: 0, working: 1, idle: 2 }
const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" })

export function sortFleetMachines<T extends FleetGridMachine>(machines: T[]) {
	return [...machines].sort(
		(a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || collator.compare(a.title, b.title),
	)
}

export function MachineFleetGrid<T extends FleetGridMachine>({
	machines,
	onSelect,
	selectedId,
	className,
}: {
	machines: T[]
	onSelect: (machine: T) => void
	selectedId?: string | null
	className?: string
}) {
	if (machines.length === 0) {
		return (
			<PanelEmpty>
				<div className="w-14 opacity-50">
					<MachineFigure status="idle" />
				</div>
				<p>No machines match this filter.</p>
			</PanelEmpty>
		)
	}

	return (
		<ul className={cn("grid grid-cols-2 border-t border-border sm:grid-cols-4", className)}>
			{sortFleetMachines(machines).map((machine) => {
				const meta = MACHINE_STATUS[machine.status]
				const isSelected = selectedId != null && machine.id === selectedId
				return (
					<li
						key={machine.id}
						className="border-r border-b border-border even:border-r-0 sm:even:border-r sm:nth-[4n]:border-r-0"
					>
						<button
							type="button"
							aria-current={isSelected ? "true" : undefined}
							aria-label={`${machine.title}, ${meta.label}`}
							onClick={() => onSelect(machine)}
							className={cn(
								"group flex h-full w-full flex-col items-center gap-2 px-3 pt-4 pb-3 text-center transition-colors duration-150 ease-out hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none active:scale-[0.98] motion-reduce:active:scale-100",
								machine.status === "unavailable" && "bg-status-down/6",
								isSelected && "bg-muted/70 ring-2 ring-inset ring-ring",
							)}
						>
							<div className="w-16 sm:w-[4.5rem]">
								<MachineFigure status={machine.status} />
							</div>
							<span className="w-full truncate text-xs font-semibold">{machine.title}</span>
							<span className={cn("text-[11px] font-medium", TONE_TEXT[meta.tone])}>{meta.label}</span>
						</button>
					</li>
				)
			})}
		</ul>
	)
}

export function MachineFleetStatusLegend({
	counts,
	showCounts = false,
}: {
	counts: { idle: number; working: number; unavailable: number }
	showCounts?: boolean
}) {
	return (
		<ul className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border px-4 py-3 text-[11px] text-muted-foreground">
			{(Object.keys(MACHINE_STATUS) as MachineStatus[]).map((status) => (
				<li key={status} className="flex items-center gap-2">
					<span aria-hidden className={cn("size-2", TONE_BG[MACHINE_STATUS[status].tone])} />
					{MACHINE_STATUS[status].label}
					{showCounts ? (
						<span className="font-semibold text-foreground tabular-nums">{counts[status]}</span>
					) : null}
				</li>
			))}
		</ul>
	)
}