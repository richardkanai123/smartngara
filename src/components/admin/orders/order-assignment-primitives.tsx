import type { ReactNode } from "react"

export function OrderAssignmentSectionTitle({ children }: { children: ReactNode }) {
	return (
		<p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
			{children}
		</p>
	)
}

export function OrderAssignmentRow({
	label,
	value,
	action,
}: {
	label: string
	value: string
	action?: ReactNode
}) {
	return (
		<div className="flex flex-wrap items-start justify-between gap-2">
			<div className="min-w-0">
				<p className="text-[11px] text-muted-foreground">{label}</p>
				<p className="text-sm font-semibold">{value}</p>
			</div>
			{action}
		</div>
	)
}