"use client"

import { api } from "@convex/_generated/api"
import { useQuery } from "convex/react"
import { useEffect, useMemo, useRef, useState } from "react"

import { MachineFigure } from "@/components/admin/art/machine-figure"
import AddNewMachine from "@/components/admin/machines/add-new-machine"
import { MachineFleetGrid, MachineFleetStatusLegend } from "@/components/admin/machines/machine-fleet-grid"
import {
	MachineFleetFilterTabs,
	type MachineFleetStatusFilter,
} from "@/components/admin/machines/machine-fleet-filter-tabs"
import { MachineManageSheet } from "@/components/admin/machines/machine-manage-sheet"
import { MachinesPageSkeleton } from "@/components/admin/machines/machines-page-skeleton"
import { MachinesPageSummary } from "@/components/admin/machines/machines-page-summary"
import type { FleetMachineRow } from "@/components/admin/machines/types"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { AdminBackLink } from "@/components/admin/shell/admin-back-link"

export function AdminMachinesPage() {
	const data = useQuery(api.lib.machines.listMachinesForAdmin)
	const currentUser = useQuery(api.lib.userRoles.getCurrentUserWithRole)
	const canManageFleet = currentUser?.role === "admin"
	const [filter, setFilter] = useState<MachineFleetStatusFilter>("all")
	const [selected, setSelected] = useState<FleetMachineRow | null>(null)
	const [sheetOpen, setSheetOpen] = useState(false)
	const fleetPanelRef = useRef<HTMLElement>(null)
	const filterRef = useRef(filter)

	const visible = useMemo(() => {
		if (!data) return []
		if (filter === "all") return data.machines
		return data.machines.filter((machine) => machine.status === filter)
	}, [data, filter])

	const machineForSheet = useMemo(() => {
		if (!selected || !data) return selected
		return data.machines.find((machine) => machine.id === selected.id) ?? selected
	}, [data, selected])

	useEffect(() => {
		if (filterRef.current === filter) return
		filterRef.current = filter
		fleetPanelRef.current?.scrollIntoView({ block: "nearest", behavior: "auto" })
	}, [filter])

	if (data === undefined) {
		return <MachinesPageSkeleton />
	}

	const total = data.machines.length
	const panelMeta =
		filter === "all"
			? `${total} machine${total === 1 ? "" : "s"}`
			: `${visible.length} shown`

	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />

			<header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<h1 className="font-heading text-xl tracking-tight text-foreground">Machines</h1>
					<p className="mt-1 text-xs text-muted-foreground">
						Washer and dryer fleet — status, capacity, and assignments
					</p>
				</div>
				{canManageFleet ? (
					<div className="shrink-0">
						<AddNewMachine />
					</div>
				) : null}
			</header>

			<MachinesPageSummary totalMachines={total} counts={data.counts} />

			<Panel ref={fleetPanelRef} title="Fleet board" meta={total > 0 ? panelMeta : undefined} id="fleet-panel">
				{total === 0 ? (
					<PanelEmpty>
						<div className="w-14 opacity-50">
							<MachineFigure status="idle" />
						</div>
						<p>No machines registered yet.</p>
						{canManageFleet ? <AddNewMachine /> : null}
					</PanelEmpty>
				) : (
					<>
						<div className="border-b border-border px-4 pt-1 pb-3">
							<MachineFleetFilterTabs
								value={filter}
								onValueChange={setFilter}
								counts={data.counts}
								total={total}
							/>
						</div>
						<MachineFleetGrid
							machines={visible}
							selectedId={sheetOpen ? machineForSheet?.id : null}
							onSelect={(machine) => {
								setSelected(machine)
								setSheetOpen(true)
							}}
						/>
						<MachineFleetStatusLegend counts={data.counts} />
					</>
				)}
			</Panel>

			<MachineManageSheet
				machine={machineForSheet}
				canDelete={canManageFleet}
				open={sheetOpen && machineForSheet !== null}
				onOpenChange={(open) => {
					setSheetOpen(open)
					if (!open) setSelected(null)
				}}
			/>
		</div>
	)
}