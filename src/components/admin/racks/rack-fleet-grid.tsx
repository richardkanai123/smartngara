"use client"

import { Lock } from "@phosphor-icons/react"

import { RackFigure } from "@/components/admin/art/rack-figure"
import { PanelEmpty } from "@/components/admin/dashboard/panel"
import { RACK_STATUS, TONE_BG, TONE_TEXT, type RackStatus } from "@/components/admin/status"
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
				return (
					<li
						key={rack.id}
						className="border-r border-b border-border even:border-r-0 sm:even:border-r sm:nth-[4n]:border-r-0"
					>
						<button
							type="button"
							aria-current={isSelected ? "true" : undefined}
							aria-label={`${rack.label}, ${meta.label}${rack.isReserved ? ", reserved" : ""}`}
							onClick={() => onSelect(rack)}
							className={cn(
								"group flex h-full w-full flex-col items-center gap-2 px-3 pt-4 pb-3 text-center transition-colors duration-150 ease-out hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none active:scale-[0.98] motion-reduce:active:scale-100",
								rack.status === "out-of-order" && "bg-status-down/6",
								rack.isReserved && "bg-muted/30",
								isSelected && "bg-muted/70 ring-2 ring-inset ring-ring",
							)}
						>
							<div className="relative w-14 sm:w-16">
								<RackFigure status={rack.status} />
								{rack.isReserved ? (
									<span
										className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm"
										title="Reserved"
									>
										<Lock className="size-3" weight="fill" aria-hidden />
									</span>
								) : null}
							</div>
							<span className="w-full truncate text-xs font-semibold">{rack.label}</span>
							<span className="w-full truncate text-[10px] text-muted-foreground">{rack.location}</span>
							<span className={cn("text-[11px] font-medium", TONE_TEXT[meta.tone])}>{meta.label}</span>
							<span className="text-[10px] tabular-nums text-muted-foreground">
								{rack.activeOrderCount}/{rack.maxOrders}
							</span>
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