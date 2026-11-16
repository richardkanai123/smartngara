"use client"

import { api } from "@convex/_generated/api"
import { useQuery } from "convex/react"
import { useEffect, useMemo, useRef, useState } from "react"

import { RackFigure } from "@/components/admin/art/rack-figure"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { panelClass } from "@/components/admin/dashboard/panel"
import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import type { RackStatus } from "@/components/admin/status"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

import { AddNewRack } from "./add-new-rack"
import { RackFleetGrid, RackFleetStatusLegend } from "./rack-fleet-grid"
import { RackManageSheet } from "./rack-manage-sheet"
import type { FleetRackRow } from "./types"

type StatusFilter = RackStatus | "all"

const FILTER_TABS: { value: StatusFilter; label: string }[] = [
	{ value: "all", label: "All" },
	{ value: "available", label: "Available" },
	{ value: "occupied", label: "Occupied" },
	{ value: "full", label: "Full" },
	{ value: "maintenance", label: "Maintenance" },
	{ value: "out-of-order", label: "Out of order" },
]

function RacksPageSkeleton() {
	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div className="space-y-2">
					<Skeleton className="h-7 w-32" />
					<Skeleton className="h-4 w-48" />
				</div>
				<Skeleton className="h-9 w-28" />
			</div>
			<section className={cn(panelClass, "flex flex-col")}>
				<div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
					<Skeleton className="h-4 w-24" />
					<Skeleton className="h-4 w-20" />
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
							<Skeleton className="aspect-square w-14 sm:w-16" />
							<Skeleton className="h-3 w-20" />
							<Skeleton className="h-3 w-14" />
						</div>
					))}
				</div>
			</section>
		</div>
	)
}

export function AdminRacksPage() {
	const data = useQuery(api.lib.racks.listRacksForAdmin)
	const currentUser = useQuery(api.lib.userRoles.getCurrentUserWithRole)
	const canManageFleet = currentUser?.role === "admin"
	const [filter, setFilter] = useState<StatusFilter>("all")
	const [selected, setSelected] = useState<FleetRackRow | null>(null)
	const [sheetOpen, setSheetOpen] = useState(false)
	const fleetPanelRef = useRef<HTMLElement>(null)
	const filterRef = useRef(filter)

	const racks = useMemo((): FleetRackRow[] => {
		if (!data) return []
		return data.racks.map((rack) => ({
			id: rack.id,
			label: rack.label,
			size: rack.size,
			location: rack.location,
			status: rack.status,
			maxOrders: rack.maxOrders,
			isReserved: rack.isReserved,
			activeOrderCount: rack.activeOrderCount,
			updatedAt: rack.updatedAt,
		}))
	}, [data])

	const visible = useMemo(() => {
		if (filter === "all") return racks
		return racks.filter((rack) => rack.status === filter)
	}, [racks, filter])

	const rackForSheet = useMemo(() => {
		if (!selected) return selected
		return racks.find((rack) => rack.id === selected.id) ?? selected
	}, [racks, selected])

	useEffect(() => {
		if (filterRef.current === filter) return
		filterRef.current = filter
		fleetPanelRef.current?.scrollIntoView({ block: "nearest", behavior: "auto" })
	}, [filter])

	if (data === undefined) {
		return <RacksPageSkeleton />
	}

	const total = racks.length
	const available = data.counts.available
	const panelMeta =
		filter === "all" ? `${total} rack${total === 1 ? "" : "s"}` : `${visible.length} shown`

	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />

			<header className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="font-heading text-xl tracking-tight text-foreground">Racks</h1>
					<p className="mt-1 text-xs text-muted-foreground">
						{available} available · {total} registered
					</p>
				</div>
				{canManageFleet ? <AddNewRack /> : null}
			</header>

			<Panel ref={fleetPanelRef} title="Storage" meta={total > 0 ? panelMeta : undefined} id="racks-panel">
				{total === 0 ? (
					<PanelEmpty>
						<div className="w-14 opacity-50">
							<RackFigure />
						</div>
						<p>No racks registered yet.</p>
						{canManageFleet ? <AddNewRack /> : null}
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
						<RackFleetGrid
							racks={visible}
							selectedId={sheetOpen ? rackForSheet?.id : null}
							onSelect={(rack) => {
								setSelected(rack)
								setSheetOpen(true)
							}}
						/>
						<RackFleetStatusLegend counts={data.counts} />
					</>
				)}
			</Panel>

			<RackManageSheet
				rack={rackForSheet}
				canDelete={canManageFleet}
				open={sheetOpen && rackForSheet !== null}
				onOpenChange={(open) => {
					setSheetOpen(open)
					if (!open) setSelected(null)
				}}
			/>
		</div>
	)
}