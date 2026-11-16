"use client"

import { api } from "@convex/_generated/api"
import { useConvexAuth, useQuery } from "convex/react"
import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { Panel, PanelEmpty, panelClass } from "@/components/admin/dashboard/panel"
import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { ADMIN_INVITE_PATH } from "@/components/admin/shell/admin-nav"
import { STAFF_ADMIN_STATUS, STAFF_STATUS, type StaffStatus } from "@/components/admin/status"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

import { StaffManageSheet } from "./staff-manage-sheet"
import { StaffRosterRow } from "./staff-roster-row"
import type { StaffRosterMember } from "./types"

type StatusFilter = StaffStatus | "all"

const FILTER_TABS: { value: StatusFilter; label: string }[] = [
	{ value: "all", label: "All" },
	...STAFF_ADMIN_STATUS.map((status) => ({
		value: status,
		label: STAFF_STATUS[status].label,
	})),
]

const STATUS_RANK: Record<StaffStatus, number> = {
	suspended: 0,
	"on-rest": 1,
	"on-duty": 2,
	"off-duty": 3,
}

function StaffPageSkeleton() {
	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />
			<Skeleton className="h-8 w-40" />
			<section className={cn(panelClass, "flex flex-col")}>
				<Skeleton className="m-4 h-64 w-full" />
			</section>
		</div>
	)
}

export function AdminStaffPage() {
	const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
	const data = useQuery(
		api.lib.staff.listStaffForAdmin,
		isAuthenticated ? {} : "skip",
	)
	const [filter, setFilter] = useState<StatusFilter>("all")
	const [selected, setSelected] = useState<StaffRosterMember | null>(null)
	const [sheetOpen, setSheetOpen] = useState(false)
	const rosterPanelRef = useRef<HTMLElement>(null)
	const filterRef = useRef(filter)

	const roster = useMemo((): StaffRosterMember[] => data?.roster ?? [], [data])

	const visible = useMemo(() => {
		const rows = filter === "all" ? roster : roster.filter((member) => member.status === filter)
		return [...rows].sort(
			(a, b) =>
				STATUS_RANK[a.status] - STATUS_RANK[b.status] || a.name.localeCompare(b.name),
		)
	}, [roster, filter])

	const memberForSheet = useMemo(() => {
		if (!selected) return selected
		return roster.find((member) => member.id === selected.id) ?? selected
	}, [roster, selected])

	useEffect(() => {
		if (filterRef.current === filter) return
		filterRef.current = filter
		rosterPanelRef.current?.scrollIntoView({ block: "nearest", behavior: "auto" })
	}, [filter])

	if (isAuthLoading || !isAuthenticated || data === undefined) {
		return <StaffPageSkeleton />
	}

	const total = roster.length
	const onDuty = data.counts["on-duty"]
	const panelMeta =
		filter === "all" ? `${total} staff` : `${visible.length} shown`

	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />
			<header className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="font-heading text-xl tracking-tight text-foreground">Staff</h1>
					<p className="mt-1 text-xs text-muted-foreground">
						{onDuty} on duty · {total} on roster
						{data.counts.suspended > 0 ? ` · ${data.counts.suspended} suspended` : ""}
					</p>
				</div>
				<Link
					href={ADMIN_INVITE_PATH}
					className={cn(buttonVariants({ variant: "outline" }), "h-9 px-4 text-xs")}
				>
					Invite users
				</Link>
			</header>

			<Panel
				ref={rosterPanelRef}
				title="Roster"
				meta={total > 0 ? panelMeta : undefined}
				id="staff-roster-panel"
			>
				{total === 0 ? (
					<PanelEmpty>
						<p>No staff on the roster yet.</p>
						<Link
							href={ADMIN_INVITE_PATH}
							className="text-primary hover:underline hover:underline-offset-4"
						>
							Send an invite
						</Link>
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
						<ul className="flex flex-col">
							{visible.map((member) => (
								<StaffRosterRow
									key={member.id}
									member={member}
									selected={sheetOpen && memberForSheet?.id === member.id}
									onSelect={(row) => {
										setSelected(row)
										setSheetOpen(true)
									}}
								/>
							))}
						</ul>
					</>
				)}
			</Panel>

			<StaffManageSheet
				member={memberForSheet}
				open={sheetOpen && memberForSheet !== null}
				onOpenChange={(open) => {
					setSheetOpen(open)
					if (!open) setSelected(null)
				}}
			/>
		</div>
	)
}