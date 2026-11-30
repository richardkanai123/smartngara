"use client"

import { Package, CheckCircle, Path, Spinner } from "@phosphor-icons/react"
import { memo, type ReactNode } from "react"

import { panelClass } from "@/components/admin/dashboard/panel"
import { cn } from "@/lib/utils"

type OrderCounts = {
	pending: number
	in_transit: number
	received: number
	processing: number
	ready_for_pickup: number
	in_delivery: number
	delivered: number
	cancelled: number
}

type OrdersPageSummaryProps = {
	activeTotal: number
	totalOrders: number
	counts: OrderCounts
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
		<section className={cn(panelClass, "flex flex-col gap-3 p-4")}>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="text-xs font-medium text-muted-foreground">{label}</p>
					<p className="mt-0.5 text-3xl font-semibold leading-none tracking-tight tabular-nums">{value}</p>
					<p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p>
				</div>
				<div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
					{icon}
				</div>
			</div>
		</section>
	)
}

export const OrdersPageSummary = memo(function OrdersPageSummary({
	activeTotal,
	totalOrders,
	counts,
}: OrdersPageSummaryProps) {
	const inProcess = counts.pending + counts.received + counts.processing
	const outForDelivery = counts.in_transit + counts.in_delivery

	return (
		<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
			<StatTile
				icon={<Spinner aria-hidden />}
				label="Active pipeline"
				value={activeTotal}
				hint={`${totalOrders} orders on file`}
			/>
			<StatTile
				icon={<Package aria-hidden />}
				label="In process"
				value={inProcess}
				hint="Pending through wash"
			/>
			<StatTile
				icon={<CheckCircle aria-hidden />}
				label="Ready for pickup"
				value={counts.ready_for_pickup}
				hint="Counter handoff"
			/>
			<StatTile
				icon={<Path aria-hidden />}
				label="Out for delivery"
				value={outForDelivery}
				hint={`${counts.delivered} delivered`}
			/>
		</div>
	)
})