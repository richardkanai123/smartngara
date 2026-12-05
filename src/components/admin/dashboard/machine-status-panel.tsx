"use client"

import { useMemo, useState } from "react"

import {
	MachineFleetGrid,
	MachineFleetStatusLegend,
	sortFleetMachines,
} from "@/components/admin/machines/machine-fleet-grid"
import { MachineFigure } from "@/components/admin/art/machine-figure"
import { MachineSheet } from "@/components/admin/dashboard/machine-sheet"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import type { MachineRow } from "@/components/admin/dashboard/types"

const GRID_LIMIT = 8

export function MachineStatusPanel({ machines, className }: { machines: MachineRow[]; className?: string }) {
	const [selectedId, setSelectedId] = useState<string | null>(null)
	const [sheetOpen, setSheetOpen] = useState(false)
	const selected = machines.find((m) => m.id === selectedId) ?? null

	const visible = useMemo(
		() => sortFleetMachines(machines).slice(0, GRID_LIMIT),
		[machines],
	)

	const counts = useMemo(
		() => ({
			idle: machines.filter((m) => m.status === "idle").length,
			working: machines.filter((m) => m.status === "working").length,
			unavailable: machines.filter((m) => m.status === "unavailable").length,
		}),
		[machines],
	)

	return (
		<Panel title="Machine status" href="/admin/machines" className={className}>
			{visible.length === 0 ? (
				<PanelEmpty>
					<div className="w-14 opacity-50">
						<MachineFigure status="idle" />
					</div>
					<p>No machines registered yet.</p>
				</PanelEmpty>
			) : (
				<>
					<MachineFleetGrid
						machines={visible}
						selectedId={sheetOpen ? selectedId : null}
						onSelect={(machine) => {
							setSelectedId(machine.id)
							setSheetOpen(true)
						}}
					/>
					{machines.length > GRID_LIMIT ? (
						<p className="px-4 pt-1 text-[10px] text-muted-foreground tabular-nums">
							Showing {GRID_LIMIT} of {machines.length} in fleet
						</p>
					) : null}
				</>
			)}
			{machines.length > 0 ? <MachineFleetStatusLegend counts={counts} showCounts /> : null}
			<MachineSheet machine={selected} open={sheetOpen && selected !== null} onOpenChange={setSheetOpen} />
		</Panel>
	)
}
