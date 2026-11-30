"use client"

import { Lock } from "@phosphor-icons/react"

import { RackFigure } from "@/components/admin/art/rack-figure"
import { PanelEmpty } from "@/components/admin/dashboard/panel"
import { RackStatusChip } from "@/components/admin/rack-status-chip"
import { RACK_SIZE_COMPACT, RACK_STATUS, TONE_BG, type RackStatus } from "@/components/admin/status"
import { cn } from "@/lib/utils"

import type { FleetRackRow } from "./types"

const STATUS_ORDER: Record<RackStatus, number> = {
	"out-of-order": 0,
	maintenance: 1,
	full: 2,
	occupied: 3,
	available: 4,
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" })

export function sortFleetRacks(racks: FleetRackRow[]) {
	return [...racks].sort(
		(a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || collator.compare(a.label, b.label),
	)
}

export function RackFleetGrid({
	racks,
	onSelect,
	selectedId,
	className,
}: {
	racks: FleetRackRow[]
	onSelect: (rack: FleetRackRow) => void
	selectedId?: string | null
	className?: string
}) {
	if (racks.length === 0) {
		return (
			<PanelEmpty>
				<div className="w-14 opacity-50">
					<RackFigure />
				</div>
				<p>No racks match this filter.</p>
			</PanelEmpty>
		)
	}

	return (
		<ul className={cn("grid grid-cols-2 border-t border-border sm:grid-cols-4", className)}>
			{sortFleetRacks(racks).map((rack) => {
				const meta = RACK_STATUS[rack.status]
				const isSelected = selectedId != null && rack.id === selectedId
				const sizeLabel = RACK_SIZE_COMPACT[rack.size]
				const capacityLabel = `${rack.activeOrderCount} of ${rack.maxOrders} orders`
				return (
					<li
						key={rack.id}
						className="border-r border-b border-border even:border-r-0 sm:even:border-r sm:nth-[4n]:border-r-0"
					>
						<button
							type="button"
							aria-current={isSelected ? "true" : undefined}
							aria-label={`${rack.label}, ${sizeLabel}, ${meta.label}, ${capacityLabel}${rack.isReserved ? ", reserved" : ""}`}
							onClick={() => onSelect(rack)}
							className={cn(
								"group flex h-full w-full flex-col items-stretch gap-0 px-3 pt-4 pb-3.5 text-center transition-colors duration-150 ease-out hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none active:scale-[0.98] motion-reduce:active:scale-100",
								rack.status === "out-of-order" && "bg-status-down/6",
								rack.isReserved && "bg-muted/30",
								isSelected && "bg-muted/70 ring-2 ring-inset ring-ring",
							)}
						>
							<div className="mx-auto mb-3 w-[4.25rem] sm:w-[4.75rem]">
								<div className="relative">
									<RackFigure
										status={rack.status}
										activeOrderCount={rack.activeOrderCount}
										maxOrders={rack.maxOrders}
									/>
									{rack.isReserved ? (
										<span
											className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm"
											title="Reserved"
										>
											<Lock className="size-3" weight="fill" aria-hidden />
										</span>
									) : null}
								</div>
								<p className="mt-2 text-[11px] font-semibold tabular-nums tracking-tight text-foreground">
									<span className="text-sm">{rack.activeOrderCount}</span>
									<span className="font-normal text-muted-foreground">/{rack.maxOrders}</span>
								</p>
							</div>
							<div className="flex min-w-0 flex-col items-center gap-2">
								<span className="w-full truncate font-heading text-sm font-semibold tracking-tight text-foreground">
									{rack.label}
								</span>
								<div className="flex flex-wrap items-center justify-center gap-1.5">
									<span className="inline-flex h-5 items-center rounded-md border border-border bg-background px-1.5 text-[10px] font-semibold leading-none text-muted-foreground">
										{sizeLabel}
									</span>
									<RackStatusChip status={rack.status} size="sm" />
								</div>
							</div>
						</button>
					</li>
				)
			})}
		</ul>
	)
}

export function RackFleetStatusLegend({
	counts,
}: {
	counts: Record<RackStatus, number>
}) {
	return (
		<ul className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border px-4 py-3 text-[11px] text-muted-foreground">
			{(Object.keys(RACK_STATUS) as RackStatus[]).map((status) => (
				<li key={status} className="flex items-center gap-2">
					<span aria-hidden className={cn("size-2", TONE_BG[RACK_STATUS[status].tone])} />
					{RACK_STATUS[status].label}
					<span className="font-semibold text-foreground tabular-nums">{counts[status]}</span>
				</li>
			))}
		</ul>
	)
}