"use client"

import { api } from "@convex/_generated/api"
import { useQuery } from "convex/react"
import { useEffect, useMemo, useRef, useState } from "react"

import { MachineFigure } from "@/components/admin/art/machine-figure"
import AddNewMachine from "@/components/admin/machines/add-new-machine"
import { MachineFleetGrid, MachineFleetStatusLegend } from "@/components/admin/machines/machine-fleet-grid"
import { MachineManageSheet } from "@/components/admin/machines/machine-manage-sheet"
import type { FleetMachineRow } from "@/components/admin/machines/types"
import type { MachineStatus } from "@/components/admin/status"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { panelClass } from "@/components/admin/dashboard/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

type StatusFilter = MachineStatus | "all"

const FILTER_TABS: { value: StatusFilter; label: string }[] = [
	{ value: "all", label: "All" },
	{ value: "working", label: "Running" },
	{ value: "idle", label: "Idle" },
	{ value: "unavailable", label: "Out of order" },
]

function MachinesPageSkeleton() {
	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div className="space-y-2">
					<Skeleton className="h-7 w-32" />
					<Skeleton className="h-4 w-48" />
				</div>
				<Skeleton className="h-9 w-36" />
			</div>
			<section className={cn(panelClass, "flex flex-col")}>
				<div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
					<Skeleton className="h-4 w-20" />
					<Skeleton className="h-4 w-24" />
				</div>
				<div className="flex gap-2 border-b border-border px-4 pb-3">
					{Array.from({ length: 4 }).map((_, i) => (
						<Skeleton key={i} className="h-8 w-20" />
					))}
				</div>
				<div className="grid grid-cols-2 border-t border-border sm:grid-cols-4">
					{Array.from({ length: 8 }).map((_, i) => (
						<div
							key={i}
							className="flex flex-col items-center gap-2 border-r border-b border-border px-3 py-6 even:border-r-0 sm:even:border-r sm:nth-[4n]:border-r-0"
						>
							<Skeleton className="aspect-square w-16 sm:w-[4.5rem]" />
							<Skeleton className="h-3 w-20" />
							<Skeleton className="h-3 w-14" />
						</div>
					))}
				</div>
			</section>
		</div>
	)
}

export function AdminMachinesPage() {
	const data = useQuery(api.lib.machines.listMachinesForAdmin)
	const currentUser = useQuery(api.lib.userRoles.getCurrentUserWithRole)
	const canManageFleet = currentUser?.role === "admin"
	const [filter, setFilter] = useState<StatusFilter>("all")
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
	const running = data.counts.working
	const panelMeta =
		filter === "all"
			? `${total} machine${total === 1 ? "" : "s"}`
			: `${visible.length} shown`

	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<header className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="font-heading text-xl tracking-tight text-foreground">Machines</h1>
					<p className="mt-1 text-xs text-muted-foreground">
						{running} running · {total} in fleet
					</p>
				</div>
				{canManageFleet ? <AddNewMachine /> : null}
			</header>

			<Panel ref={fleetPanelRef} title="Fleet" meta={total > 0 ? panelMeta : undefined} id="fleet-panel">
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
						<div className="border-b border-border px-4 pb-3">
							<Tabs
								value={filter}
								onValueChange={(value) => setFilter(value as StatusFilter)}
							>
								<TabsList variant="line" className="h-9 w-full justify-start overflow-x-auto sm:w-auto">
									{FILTER_TABS.map((tab) => (
										<TabsTrigger key={tab.value} value={tab.value} className="text-xs">
											{tab.label}
											{tab.value === "all" ? (
												<span className="ml-1.5 tabular-nums text-muted-foreground">{total}</span>
											) : (
												<span className="ml-1.5 tabular-nums text-muted-foreground">
													{data.counts[tab.value]}
												</span>
											)}
										</TabsTrigger>
									))}
								</TabsList>
							</Tabs>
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