import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/** Shared card shell aligned with auth `AuthSplit` (ring + muted tray). */
export function OpsFrame({
	children,
	className,
	highlight,
}: {
	children: ReactNode
	className?: string
	/** Subtle primary wash for the focal (3D) column */
	highlight?: boolean
}) {
	return (
		<div className="overflow-hidden bg-muted p-1 ring-1 ring-foreground/10">
			<div
				className={cn(
					"bg-card text-card-foreground ring-1 ring-border",
					highlight &&
						"bg-[color-mix(in_oklch,var(--primary)_7%,var(--card))]",
					className,
				)}
			>
				{children}
			</div>
		</div>
	)
}
