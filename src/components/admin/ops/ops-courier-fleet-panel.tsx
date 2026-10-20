"use client"

import { NavigationArrow, Truck } from "@phosphor-icons/react"
import { useEffect, useRef } from "react"

import { OpsFrame } from "@/components/admin/ops/ops-frame"
import { cn } from "@/lib/utils"

type CourierRow = {
	id: string
	name: string
	status: string
	vehicle: string
}

function hashOffset(id: string, max: number) {
	let h = 0
	for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0
	return Math.abs(h) % max
}

export function OpsCourierFleetPanel({
	couriers,
	activeCount,
}: {
	couriers: CourierRow[]
	activeCount: number
}) {
	const canvasRef = useRef<HTMLCanvasElement>(null)

	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) return
		const parent = canvas.parentElement
		if (!parent) return

		const ctx = canvas.getContext("2d")
		if (!ctx) return

		let frame = 0
		let raf = 0

		const draw = () => {
			const w = parent.clientWidth
			const h = parent.clientHeight
			canvas.width = w
			canvas.height = h

			ctx.fillStyle = "color-mix(in oklch, var(--background) 92%, var(--foreground))"
			ctx.fillRect(0, 0, w, h)

			ctx.strokeStyle = "color-mix(in oklch, var(--border) 80%, transparent)"
			ctx.lineWidth = 1
			for (let x = 0; x < w; x += 28) {
				ctx.beginPath()
				ctx.moveTo(x, 0)
				ctx.lineTo(x, h)
				ctx.stroke()
			}
			for (let y = 0; y < h; y += 28) {
				ctx.beginPath()
				ctx.moveTo(0, y)
				ctx.lineTo(w, y)
				ctx.stroke()
			}

			couriers.forEach((c, i) => {
				const baseX = 24 + hashOffset(c.id, Math.max(1, w - 48))
				const baseY = 20 + hashOffset(c.id + "y", Math.max(1, h - 40))
				const drift = Math.sin(frame / 40 + i) * 6
				const x = baseX + drift
				const y = baseY + Math.cos(frame / 50 + i) * 4

				ctx.fillStyle = "var(--chart-4)"
				ctx.beginPath()
				ctx.arc(x, y, 5, 0, Math.PI * 2)
				ctx.fill()

				ctx.strokeStyle = "var(--primary)"
				ctx.beginPath()
				ctx.moveTo(x, y)
				ctx.lineTo(x + 18, y + 12)
				ctx.stroke()
			})

			frame += 1
			raf = requestAnimationFrame(draw)
		}

		draw()
		return () => cancelAnimationFrame(raf)
	}, [couriers])

	return (
		<OpsFrame className="flex h-[min(520px,70dvh)] flex-col overflow-hidden">
			<header className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5 md:px-4">
				<div className="flex items-center gap-2">
					<NavigationArrow className="size-4 text-chart-4" weight="duotone" />
					<h2 className="text-sm font-medium tracking-tight">Courier fleet</h2>
				</div>
				<span className="font-mono text-[10px] text-chart-4">
					{activeCount} active
				</span>
			</header>

			<div className="relative mx-3 mt-3 h-44 overflow-hidden rounded-sm border border-border bg-background md:mx-4">
				<canvas ref={canvasRef} className="size-full" />
				<p className="absolute top-2 left-2 rounded-sm border border-border bg-card/90 px-2 py-0.5 font-mono text-[9px] text-muted-foreground">
					Dispatch zone
				</p>
			</div>

			<ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 md:p-4">
				{couriers.length === 0 ? (
					<li className="text-sm text-muted-foreground">No couriers listed.</li>
				) : (
					couriers.slice(0, 10).map((c) => (
						<li
							key={c.id}
							className="rounded-sm border border-border bg-card/80 p-3"
						>
							<div className="flex items-center justify-between gap-2">
								<div className="flex items-center gap-2">
									<Truck className="size-4 text-chart-4" weight="duotone" />
									<span className="text-xs font-medium">{c.name}</span>
								</div>
								<span
									className={cn(
										"font-mono text-[9px] uppercase tracking-wide",
										c.status.includes("delivery") || c.status.includes("transit")
											? "text-primary"
											: "text-muted-foreground",
									)}
								>
									{c.status.replace(/-/g, " ")}
								</span>
							</div>
							<p className="mt-1 font-mono text-[10px] text-muted-foreground">
								{c.vehicle}
							</p>
						</li>
					))
				)}
			</ul>
		</OpsFrame>
	)
}
