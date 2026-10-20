"use client"

import type { ReactNode } from "react"
import { useEffect, useRef, useState } from "react"
import { ResponsiveContainer } from "recharts"

import { cn } from "@/lib/utils"

const CHART_HEIGHT_PX = 176

/**
 * Recharts 3 only gets valid dimensions after the parent has laid out.
 * This slot measures its box and passes numeric width/height to ResponsiveContainer.
 */
export function OpsChartSlot({
	children,
	className,
}: {
	children: ReactNode
	className?: string
}) {
	const ref = useRef<HTMLDivElement>(null)
	const [size, setSize] = useState<{ width: number; height: number } | null>(
		null,
	)

	useEffect(() => {
		const node = ref.current
		if (!node) return

		const measure = () => {
			const { width, height } = node.getBoundingClientRect()
			const w = Math.floor(width)
			const h = Math.floor(height)
			if (w > 0 && h > 0) {
				setSize({ width: w, height: h })
			}
		}

		measure()
		const ro = new ResizeObserver(() => measure())
		ro.observe(node)
		return () => ro.disconnect()
	}, [])

	return (
		<div
			ref={ref}
			className={cn("w-full min-w-0 shrink-0", className)}
			style={{ height: CHART_HEIGHT_PX }}
		>
			{size ? (
				<ResponsiveContainer
					width={size.width}
					height={size.height}
					minWidth={0}
					minHeight={0}
				>
					{children}
				</ResponsiveContainer>
			) : null}
		</div>
	)
}
