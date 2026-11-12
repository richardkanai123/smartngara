"use client"

import { type ReactElement, useEffect, useRef, useState } from "react"
import { ResponsiveContainer } from "recharts"

import { cn } from "@/lib/utils"

/** Recharts 3 needs a laid-out parent; measure the box and pass numeric dimensions. */
export function ChartBox({
	children,
	className,
}: {
	children: ReactElement
	className?: string
}) {
	const ref = useRef<HTMLDivElement>(null)
	const [size, setSize] = useState<{ width: number; height: number } | null>(null)

	useEffect(() => {
		const node = ref.current
		if (!node) return

		const measure = () => {
			const { width, height } = node.getBoundingClientRect()
			if (width > 0 && height > 0) {
				setSize({ width: Math.floor(width), height: Math.floor(height) })
			}
		}

		measure()
		const observer = new ResizeObserver(measure)
		observer.observe(node)
		return () => observer.disconnect()
	}, [])

	return (
		<div ref={ref} className={cn("w-full min-w-0", className)}>
			{size ? (
				<ResponsiveContainer width={size.width} height={size.height}>
					{children}
				</ResponsiveContainer>
			) : null}
		</div>
	)
}
