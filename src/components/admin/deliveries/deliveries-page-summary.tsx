"use client"

import { CheckCircle, Path, Spinner, Storefront } from "@phosphor-icons/react"
import { memo, type ReactNode } from "react"

import { panelClass } from "@/components/admin/dashboard/panel"
import { cn } from "@/lib/utils"

import type { DeliveryStatusCounts } from "./types"

type DeliveriesPageSummaryProps = {
	activeTotal: number
	totalDeliveries: number
	counts: DeliveryStatusCounts
}

function StatTile({
	icon,
	label,
	value,
	hint,
}: {
	icon: ReactNode
	label: string
	value: number
	hint: string
}) {
	return (
		<section
			className={cn(
				panelClass,
				"flex flex-col gap-3 p-4 transition-[transform,box-shadow] duration-200 ease-out motion-reduce:transition-none hover:-translate-y-0.5 hover:shadow-sm",
			)}
		>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="text-xs font-medium text-muted-foreground">{label}</p>
					<p className="mt-0.5 text-3xl font-semibold leading-none tracking-tight tabular-nums">
						{value}
					</p>
					<p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p>
				</div>
				<div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
					{icon}
				</div>
			</div>
		</section>
	)
}

export const DeliveriesPageSummary = memo(function DeliveriesPageSummary({
	activeTotal,
	totalDeliveries,
	counts,
}: DeliveriesPageSummaryProps) {
	const onRoute = counts["picking-up"] + counts.delivering

	return (
		<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
			<StatTile
				icon={<Spinner aria-hidden />}
				label="Active runs"
				value={activeTotal}
				hint={`${totalDeliveries} delivery records`}
			/>
			<StatTile
				icon={<Path aria-hidden />}
				label="On the road"
				value={onRoute}
				hint="Pickup or return leg in progress"
			/>
			<StatTile
				icon={<Storefront aria-hidden />}
				label="At shop"
				value={counts["at-shop"]}
				hint="Laundry in-house between legs"
			/>
			<StatTile
				icon={<CheckCircle aria-hidden />}
				label="Completed"
				value={counts.completed}
				hint={
					counts.cancelled > 0
						? `${counts.cancelled} cancelled`
						: "Closed delivery runs"
				}
			/>
		</div>
	)
})