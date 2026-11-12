"use client"

import { useState } from "react"

import { cn } from "@/lib/utils"

import { MachineFigure } from "@/components/admin/art/machine-figure"
import { MACHINE_STATUS, type MachineStatus, TONE_BG, TONE_TEXT } from "@/components/admin/status"
import { MachineSheet } from "@/components/admin/dashboard/machine-sheet"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import type { MachineRow } from "@/components/admin/dashboard/types"

const GRID_LIMIT = 8
const STATUS_ORDER: Record<MachineStatus, number> = { unavailable: 0, working: 1, idle: 2 }

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" })

export function MachineStatusPanel({ machines, className }: { machines: MachineRow[]; className?: string }) {
	const [selectedId, setSelectedId] = useState<string | null>(null)
	const [sheetOpen, setSheetOpen] = useState(false)
	const selected = machines.find((m) => m.id === selectedId) ?? null

	const visible = [...machines]
		.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || collator.compare(a.title, b.title))
		.slice(0, GRID_LIMIT)

	return (
		<Panel
			title="Machine status"
			meta={machines.length > GRID_LIMIT ? `${GRID_LIMIT} of ${machines.length}` : undefined}
			href="/admin/machines"
			className={className}
		>
			{visible.length === 0 ? (
				<PanelEmpty>
					<div className="w-14 opacity-50">
						<MachineFigure status="idle" />
					</div>
					<p>No machines registered yet.</p>
				</PanelEmpty>
			) : (
				<ul className="grid grid-cols-2 border-t border-border sm:grid-cols-4">
					{visible.map((machine) => {
						const meta = MACHINE_STATUS[machine.status]
						return (
							<li
								key={machine.id}
								className="border-r border-b border-border even:border-r-0 sm:even:border-r sm:nth-[4n]:border-r-0"
							>
								<button
									type="button"
									onClick={() => {
										setSelectedId(machine.id)
										setSheetOpen(true)
									}}
									className={cn(
										"group flex h-full w-full flex-col items-center gap-2 px-3 pt-4 pb-3 text-center transition-colors duration-200 hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none",
										machine.status === "unavailable" && "bg-status-down/6",
									)}
								>
									<div className="w-16 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-translate-y-1 sm:w-[4.5rem]">
										<MachineFigure status={machine.status} />
									</div>
									<span className="w-full truncate text-xs font-semibold">{machine.title}</span>
									<span className={cn("text-[11px] font-medium", TONE_TEXT[meta.tone])}>{meta.label}</span>
								</button>
							</li>
						)
					})}
				</ul>
			)}
			{machines.length > 0 ? (
				<ul className="mt-auto flex flex-wrap gap-x-5 gap-y-2 border-t border-border px-4 py-3 text-[11px] text-muted-foreground">
					{(Object.keys(MACHINE_STATUS) as MachineStatus[]).map((status) => (
						<li key={status} className="flex items-center gap-2">
							<span aria-hidden className={cn("size-2", TONE_BG[MACHINE_STATUS[status].tone])} />
							{MACHINE_STATUS[status].label}
							<span className="font-semibold text-foreground tabular-nums">
								{machines.filter((m) => m.status === status).length}
							</span>
						</li>
					))}
				</ul>
			) : null}
			<MachineSheet machine={selected} open={sheetOpen && selected !== null} onOpenChange={setSheetOpen} />
		</Panel>
	)
}
