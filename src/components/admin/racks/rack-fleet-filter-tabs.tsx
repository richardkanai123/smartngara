"use client"

import { useMemo } from "react"

import { RACK_STATUS, TONE_BG, type RackStatus } from "@/components/admin/status"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

export type RackFleetStatusFilter = RackStatus | "all"

const FILTER_TABS: {
	value: RackFleetStatusFilter
	label: string
}[] = [
		{ value: "all", label: "All" },
		{ value: "available", label: "Available" },
		{ value: "occupied", label: "Occupied" },
		{ value: "full", label: "Full" },
		{ value: "maintenance", label: "Maintenance" },
		{ value: "out-of-order", label: "Out of order" },
	]

function tabCount(
	tab: (typeof FILTER_TABS)[number],
	counts: Record<RackStatus, number>,
	total: number,
) {
	return tab.value === "all" ? total : counts[tab.value]
}

function FilterStatusDot({ status }: { status: RackFleetStatusFilter }) {
	if (status === "all") return null
	const tone = RACK_STATUS[status].tone
	return (
		<span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", TONE_BG[tone])} />
	)
}

function FilterCountBadge({ count, className }: { count: number; className?: string }) {
	return (
		<span
			className={cn(
				"inline-flex min-w-[1.375rem] items-center justify-center rounded-sm bg-muted px-1.5 py-px text-[10px] font-semibold tabular-nums text-muted-foreground",
				className,
			)}
		>
			{count}
		</span>
	)
}

export function RackFleetFilterTabs({
	value,
	onValueChange,
	counts,
	total,
	className,
}: {
	value: RackFleetStatusFilter
	onValueChange: (value: RackFleetStatusFilter) => void
	counts: Record<RackStatus, number>
	total: number
	className?: string
}) {
	const selected = useMemo(
		() => FILTER_TABS.find((tab) => tab.value === value) ?? FILTER_TABS[0],
		[value],
	)
	const selectedCount = tabCount(selected, counts, total)

	return (
		<div className={cn("min-w-0", className)}>
			<div className="md:hidden">
				<Select
					value={value}
					onValueChange={(next) => onValueChange(next as RackFleetStatusFilter)}
				>
					<SelectTrigger className="h-10 w-full" aria-label="Filter racks by status">
						<span className="flex min-w-0 flex-1 items-center gap-2 text-left">
							<FilterStatusDot status={selected.value} />
							<span className="min-w-0 truncate font-medium">{selected.label}</span>
							<FilterCountBadge count={selectedCount} className="ml-auto shrink-0" />
						</span>
					</SelectTrigger>
					<SelectContent align="start" className="w-(--anchor-width)">
						{FILTER_TABS.map((tab) => {
							const count = tabCount(tab, counts, total)
							return (
								<SelectItem key={tab.value} value={tab.value} className="py-2.5">
									<span className="flex w-full items-center gap-2">
										<FilterStatusDot status={tab.value} />
										<span className="min-w-0 flex-1 truncate">{tab.label}</span>
										<FilterCountBadge count={count} className="shrink-0" />
									</span>
								</SelectItem>
							)
						})}
					</SelectContent>
				</Select>
			</div>

			<Tabs
				value={value}
				onValueChange={(next) => onValueChange(next as RackFleetStatusFilter)}
				className="hidden md:block"
			>
				<TabsList
					variant="line"
					className="h-auto min-h-9 w-full flex-wrap items-center justify-start gap-x-1 gap-y-2 bg-transparent p-0 lg:flex-nowrap"
				>
					{FILTER_TABS.map((tab) => {
						const count = tabCount(tab, counts, total)
						return (
							<TabsTrigger
								key={tab.value}
								value={tab.value}
								className="h-9 max-w-none flex-none gap-1.5 rounded-sm px-3 py-1 data-active:[&_.rack-filter-count]:bg-foreground/10 data-active:[&_.rack-filter-count]:text-foreground"
							>
								<FilterStatusDot status={tab.value} />
								<span>{tab.label}</span>
								<FilterCountBadge count={count} className="rack-filter-count" />
							</TabsTrigger>
						)
					})}
				</TabsList>
			</Tabs>
		</div>
	)
}