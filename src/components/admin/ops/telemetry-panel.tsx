"use client"

import { motion, useReducedMotion } from "motion/react"
import type { ReactNode } from "react"

import { OpsFrame } from "@/components/admin/ops/ops-frame"
import { cn } from "@/lib/utils"

const ease = [0.32, 0.72, 0, 1] as const

export function TelemetryPanel({
	title,
	meta,
	children,
	className,
	delay = 0,
	tall,
}: {
	title: string
	meta?: string
	children: ReactNode
	className?: string
	delay?: number
	tall?: boolean
}) {
	const reduce = useReducedMotion()

	return (
		<motion.section
			className={cn("min-h-0", className)}
			initial={reduce ? false : { opacity: 0, y: 16 }}
			animate={reduce ? undefined : { opacity: 1, y: 0 }}
			transition={{ duration: 0.65, delay, ease }}
		>
			<OpsFrame
				className={cn(
					"flex min-h-0 flex-col overflow-hidden shadow-[inset_0_1px_0_color-mix(in_oklch,var(--foreground)_5%,transparent)]",
					tall ? "min-h-[14rem] md:min-h-[18rem]" : "min-h-[10rem]",
				)}
			>
				<header className="flex items-baseline justify-between gap-2 border-b border-border px-3 py-2 md:px-4">
					<h2 className="text-sm font-medium tracking-tight text-foreground">
						{title}
					</h2>
					{meta ? (
						<span className="font-mono text-[10px] tabular-nums text-primary">
							{meta}
						</span>
					) : null}
				</header>
				<div className="min-h-0 flex-1 overflow-auto p-3 md:p-4">{children}</div>
			</OpsFrame>
		</motion.section>
	)
}
