import Link from "next/link"
import { memo, type ReactNode } from "react"

import { cn } from "@/lib/utils"

import { type StatusTone, TONE_BG } from "@/components/admin/status"
import { panelClass } from "@/components/admin/dashboard/panel"

export type SummaryBreakdown = { label: string; value: number; tone?: StatusTone }

type SummaryCardProps = {
	href: string
	figure: ReactNode
	label: string
	value: number
	caption: string
	breakdown: SummaryBreakdown[]
}

export const SummaryCard = memo(function SummaryCard({
	href,
	figure,
	label,
	value,
	caption,
	breakdown,
}: SummaryCardProps) {
	return (
		<Link
			href={href}
			className={cn(
				panelClass,
				"group flex flex-col gap-4 p-4 transition-colors duration-200 hover:border-primary/40 focus-visible:border-ring focus-visible:outline-none",
			)}
		>
			<div className="flex items-center gap-4">
				<div className="size-14 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-translate-y-0.5">
					{figure}
				</div>
				<div className="min-w-0">
					<p className="text-xs font-medium text-muted-foreground">{label}</p>
					<p className="text-3xl leading-none font-semibold tracking-tight tabular-nums">{value}</p>
					<p className="mt-1 text-[11px] text-muted-foreground">{caption}</p>
				</div>
			</div>
			<dl className="mt-auto grid grid-cols-3 divide-x divide-border border-t border-border pt-3">
				{breakdown.map((item) => (
					<div key={item.label} className="flex min-w-0 flex-col-reverse justify-end gap-1 px-2.5 first:pl-0 last:pr-0">
						<dt className="flex min-w-0 items-start gap-1.5 text-[11px] leading-tight text-muted-foreground">
							{item.tone ? <span aria-hidden className={cn("mt-1 size-1.5 shrink-0", TONE_BG[item.tone])} /> : null}
							<span className="min-w-0">{item.label}</span>
						</dt>
						<dd className="text-sm leading-none font-semibold tabular-nums">{item.value}</dd>
					</div>
				))}
			</dl>
		</Link>
	)
})
