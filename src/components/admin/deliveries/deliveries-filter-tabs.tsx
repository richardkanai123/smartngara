"use client"

import { useMemo } from "react"

import {
	DELIVERY_STATUS_CLASS,
	DELIVERY_STATUS_LABEL,
	type DeliveryStatus,
} from "@/components/admin/status"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

import type { DeliveryStatusCounts } from "./types"

export type DeliveryFleetStatusFilter = DeliveryStatus | "all" | "active" | "on-route"

const FILTER_TABS: {
	value: DeliveryFleetStatusFilter
	label: string
}[] = [
		{ value: "all", label: "All" },
		{ value: "active", label: "Active" },
		{ value: "on-route", label: "On route" },
		{ value: "picking-up", label: "Picking up" },
		{ value: "at-shop", label: "At shop" },
		{ value: "delivering", label: "Delivering" },
		{ value: "completed", label: "Completed" },
	]

function tabCount(
	tab: (typeof FILTER_TABS)[number],
	counts: DeliveryStatusCounts,
	total: number,
	activeTotal: number,
) {
	switch (tab.value) {
		case "all":
			return total
		case "active":
			return activeTotal
		case "on-route":
			return counts["picking-up"] + counts.delivering
		default:
			return counts[tab.value]
	}
}

function matchesFilter(status: DeliveryStatus, filter: DeliveryFleetStatusFilter): boolean {
	if (filter === "all") return true
	if (filter === "active") {
		return status !== "completed" && status !== "cancelled"
	}
	if (filter === "on-route") {
		return status === "picking-up" || status === "delivering"
	}
	return status === filter
}

export function deliveryMatchesStatusFilter(
	status: DeliveryStatus,
	filter: DeliveryFleetStatusFilter,
): boolean {
	return matchesFilter(status, filter)
}

function FilterStatusDot({ filter }: { filter: DeliveryFleetStatusFilter }) {
	if (filter === "all" || filter === "active" || filter === "on-route") {
		return null
	}
	const toneClass = DELIVERY_STATUS_CLASS[filter]
	return (
		<span
			aria-hidden
			className={cn("size-1.5 shrink-0 rounded-full bg-current opacity-80", toneClass)}
		/>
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

export function DeliveriesFilterTabs({
	value,
	onValueChange,
	counts,
	total,
	activeTotal,
	className,
}: {
	value: DeliveryFleetStatusFilter
	onValueChange: (value: DeliveryFleetStatusFilter) => void
	counts: DeliveryStatusCounts
	total: number
	activeTotal: number
	className?: string
}) {
	const selected = useMemo(
		() => FILTER_TABS.find((tab) => tab.value === value) ?? FILTER_TABS[0],
		[value],
	)
	const selectedCount = tabCount(selected, counts, total, activeTotal)

	return (
		<div className={cn("min-w-0", className)}>
			<div className="md:hidden">
				<Select
					value={value}
					onValueChange={(next) => onValueChange(next as DeliveryFleetStatusFilter)}
				>
					<SelectTrigger className="h-10 w-full" aria-label="Filter deliveries by status">
						<span className="flex min-w-0 flex-1 items-center gap-2 text-left">
							<FilterStatusDot filter={selected.value} />
							<span className="min-w-0 truncate font-medium">{selected.label}</span>
							<FilterCountBadge count={selectedCount} className="ml-auto shrink-0" />
						</span>
					</SelectTrigger>
					<SelectContent align="start" className="w-(--anchor-width)">
						{FILTER_TABS.map((tab) => {
							const count = tabCount(tab, counts, total, activeTotal)
							return (
								<SelectItem key={tab.value} value={tab.value} className="py-2.5">
									<span className="flex w-full items-center gap-2">
										<FilterStatusDot filter={tab.value} />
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
				onValueChange={(next) => onValueChange(next as DeliveryFleetStatusFilter)}
				className="hidden md:block"
			>
				<TabsList
					variant="line"
					className="h-auto min-h-9 w-full flex-wrap items-center justify-start gap-x-1 gap-y-2 bg-transparent p-0 lg:flex-nowrap"
				>
					{FILTER_TABS.map((tab) => {
						const count = tabCount(tab, counts, total, activeTotal)
						const aria =
							tab.value === "all" || tab.value === "active" || tab.value === "on-route"
								? tab.label
								: DELIVERY_STATUS_LABEL[tab.value]
						return (
							<TabsTrigger
								key={tab.value}
								value={tab.value}
								className="h-9 max-w-none flex-none gap-1.5 rounded-sm px-3 py-1 data-active:[&_.delivery-filter-count]:bg-foreground/10 data-active:[&_.delivery-filter-count]:text-foreground"
								aria-label={`${aria}, ${count}`}
							>
								<FilterStatusDot filter={tab.value} />
								<span>{tab.label}</span>
								<FilterCountBadge count={count} className="delivery-filter-count" />
							</TabsTrigger>
						)
					})}
				</TabsList>
			</Tabs>
		</div>
	)
}