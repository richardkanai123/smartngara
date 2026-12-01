import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

export type OrderDetailFactRow = { term: string; detail: ReactNode; mono?: boolean }

export function OrderDetailFactRows({ rows }: { rows: OrderDetailFactRow[] }) {
	if (rows.length === 0) return null
	return (
		<dl className="space-y-0 text-xs">
			{rows.map((row) => (
				<div
					key={row.term}
					className="flex justify-between gap-4 border-t border-border py-2.5 first:border-t-0"
				>
					<dt className="shrink-0 text-muted-foreground">{row.term}</dt>
					<dd
						className={cn(
							"min-w-0 text-right font-medium",
							row.mono ? "tabular-nums" : "",
						)}
					>
						{row.detail}
					</dd>
				</div>
			))}
		</dl>
	)
}