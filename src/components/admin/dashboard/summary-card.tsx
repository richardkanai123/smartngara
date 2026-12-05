import Link from "next/link"
import { memo } from "react"

import { cn } from "@/lib/utils"

import { panelClass } from "@/components/admin/dashboard/panel"

type SummaryCardProps = {
	href: string
	label: string
	value: number
	caption: string
}

export const SummaryCard = memo(function SummaryCard({ href, label, value, caption }: SummaryCardProps) {
	return (
		<Link
			href={href}
			className={cn(
				panelClass,
				"group flex min-h-[4.75rem] flex-col justify-center gap-0.5 p-3",
				"transition-[transform,box-shadow,border-color] duration-200 ease-out",
				"hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-sm",
				"active:scale-[0.99] motion-reduce:transform-none motion-reduce:active:scale-100",
				"focus-visible:border-ring focus-visible:outline-none",
			)}
		>
			<p className="text-[11px] font-medium text-muted-foreground">{label}</p>
			<p className="text-2xl leading-none font-semibold tracking-tight tabular-nums">{value}</p>
			<p className="text-[10px] text-muted-foreground">{caption}</p>
		</Link>
	)
})