"use client"

import { CheckCircle, Coins, Receipt, XCircle } from "@phosphor-icons/react"
import { memo, type ReactNode } from "react"

import { panelClass } from "@/components/admin/dashboard/panel"
import { cn } from "@/lib/utils"

import { formatInvoiceMoney } from "./invoice-detail-format"

type InvoiceCounts = {
	pending: number
	partial: number
	paid: number
	cancelled: number
}

type InvoicesPageSummaryProps = {
	counts: InvoiceCounts
	outstanding: number
	shown: number
}

function MetricTile({
	icon,
	label,
	display,
	hint,
	emphasis,
}: {
	icon: ReactNode
	label: string
	display: string
	hint: string
	emphasis?: boolean
}) {
	return (
		<section className={cn(panelClass, "flex flex-col gap-3 p-4")}>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="text-xs font-medium text-muted-foreground">{label}</p>
					<p
						className={cn(
							"mt-0.5 font-semibold leading-none tracking-tight tabular-nums",
							emphasis ? "font-heading text-3xl" : "text-3xl",
						)}
					>
						{display}
					</p>
					<p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p>
				</div>
				<div className="flex size-10 shrink-0 items-center justify-center border border-border bg-muted/40 text-muted-foreground">
					{icon}
				</div>
			</div>
		</section>
	)
}

export const InvoicesPageSummary = memo(function InvoicesPageSummary({
	counts,
	outstanding,
	shown,
}: InvoicesPageSummaryProps) {
	const openCount = counts.pending + counts.partial

	return (
		<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
			<MetricTile
				icon={<Coins aria-hidden />}
				label="Outstanding"
				display={formatInvoiceMoney(outstanding)}
				hint={`${openCount} open invoice${openCount === 1 ? "" : "s"}`}
				emphasis
			/>
			<MetricTile
				icon={<Receipt aria-hidden />}
				label="Awaiting payment"
				display={String(openCount)}
				hint={`${counts.pending} pending · ${counts.partial} partial`}
			/>
			<MetricTile
				icon={<CheckCircle aria-hidden />}
				label="Paid"
				display={String(counts.paid)}
				hint="Settled on file"
			/>
			<MetricTile
				icon={<XCircle aria-hidden />}
				label="Cancelled"
				display={String(counts.cancelled)}
				hint={`${shown} shown in list`}
			/>
		</div>
	)
})