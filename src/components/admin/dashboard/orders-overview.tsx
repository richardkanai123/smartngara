"use client"

import { format, startOfDay, subDays } from "date-fns"
import { useId } from "react"
import {
	Area,
	AreaChart,
	CartesianGrid,
	Cell,
	Pie,
	PieChart,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts"

import { ChartBox } from "./chart-box"
import { Panel } from "./panel"
import type { OpsOverview } from "./types"

const TOOLTIP_STYLE = {
	background: "var(--popover)",
	border: "1px solid var(--border)",
	borderRadius: 0,
	color: "var(--popover-foreground)",
	fontSize: 11,
	padding: "6px 10px",
}

function shade(percent: number) {
	return `color-mix(in oklch, var(--primary) ${percent}%, var(--card))`
}

function lastSevenDays(createdTimes: number[], now: number) {
	const today = startOfDay(now)
	const days = Array.from({ length: 7 }, (_, i) => {
		const start = subDays(today, 6 - i)
		return {
			start: start.getTime(),
			label: format(start, "EEE"),
			date: format(start, "d MMM"),
			orders: 0,
		}
	})
	for (const time of createdTimes) {
		for (let i = days.length - 1; i >= 0; i--) {
			if (time >= days[i].start) {
				days[i].orders += 1
				break
			}
		}
	}
	return days
}

export function OrdersOverview({ data, className }: { data: OpsOverview; className?: string }) {
	const trendGradientId = useId().replace(/:/g, "")
	const { orderCounts } = data
	const stages = [
		{ name: "Received", value: orderCounts.pending, color: shade(100) },
		{ name: "Processing", value: orderCounts.processing, color: shade(72) },
		{ name: "Ready", value: orderCounts["ready-for-pickup"], color: shade(48) },
		{
			name: "Delivery",
			value: orderCounts["in-transit"] + orderCounts["on-delivery"],
			color: shade(26),
		},
	]
	const total = stages.reduce((sum, s) => sum + s.value, 0)
	const trend = lastSevenDays(data.orderCreatedTimes, data.generatedAt)
	const pieData = total > 0 ? stages : [{ name: "None", value: 1, color: "var(--muted)" }]

	return (
		<Panel title="Orders pipeline" href="/admin/orders" className={className}>
			<div className="grid grid-cols-1 gap-4 px-4 pb-4 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
				<div className="flex min-w-0 flex-col gap-3">
					<p className="text-[11px] font-medium text-muted-foreground">By stage</p>
					<div className="grid grid-cols-[5.75rem_minmax(0,1fr)] items-center gap-3">
						<div className="relative aspect-square max-h-[5.75rem] w-[5.75rem]">
							<ChartBox className="absolute inset-0">
								<PieChart>
									<Pie
										data={pieData}
										dataKey="value"
										nameKey="name"
										innerRadius="64%"
										outerRadius="100%"
										paddingAngle={total > 0 ? 3 : 0}
										stroke="var(--card)"
										strokeWidth={total > 0 ? 2 : 0}
										isAnimationActive={false}
									>
										{pieData.map((s, i) => (
											<Cell key={i} fill={s.color} />
										))}
									</Pie>
									<Tooltip
										contentStyle={TOOLTIP_STYLE}
										formatter={(value, name) => [value, name]}
									/>
								</PieChart>
							</ChartBox>
							<div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
								<span className="text-lg leading-none font-semibold tabular-nums">{total}</span>
								<span className="mt-0.5 text-[9px] text-muted-foreground">active</span>
							</div>
						</div>
						<ul className="flex flex-col gap-2 text-xs">
							{stages.map((stage) => (
								<li key={stage.name} className="flex items-center gap-2">
									<span
										aria-hidden
										className="size-2 shrink-0 rounded-none"
										style={{ background: stage.color }}
									/>
									<span className="min-w-0 flex-1 truncate text-muted-foreground">{stage.name}</span>
									<span className="shrink-0 font-semibold tabular-nums text-foreground">
										{stage.value}
									</span>
								</li>
							))}
						</ul>
					</div>
				</div>

				<div className="flex min-w-0 flex-col border-t border-border pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
					<div className="mb-2 flex items-baseline justify-between gap-2">
						<p className="text-[11px] font-medium text-muted-foreground">New orders · 7 days</p>
						<p className="text-[10px] text-muted-foreground tabular-nums">Peak {Math.max(...trend.map((d) => d.orders), 0)}</p>
					</div>
					<ChartBox className="h-[9.5rem] w-full min-w-0 lg:h-[10.5rem]">
						<AreaChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
							<defs>
								<linearGradient id={trendGradientId} x1="0" y1="0" x2="0" y2="1">
									<stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28} />
									<stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
								</linearGradient>
							</defs>
							<CartesianGrid
								vertical={false}
								stroke="var(--border)"
								strokeDasharray="3 4"
								strokeOpacity={0.6}
							/>
							<XAxis
								dataKey="label"
								axisLine={false}
								tickLine={false}
								tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
								interval={0}
								padding={{ left: 8, right: 8 }}
							/>
							<YAxis
								hide
								allowDecimals={false}
								domain={[0, (max: number) => Math.max(3, max + 1)]}
							/>
							<Tooltip
								cursor={{ stroke: "var(--border)", strokeDasharray: "4 4" }}
								contentStyle={TOOLTIP_STYLE}
								labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ""}
								formatter={(value) => [value, "Orders"]}
							/>
							<Area
								type="linear"
								dataKey="orders"
								stroke="var(--primary)"
								strokeWidth={2}
								fill={`url(#${trendGradientId})`}
								activeDot={{
									r: 4,
									strokeWidth: 2,
									stroke: "var(--card)",
									fill: "var(--primary)",
								}}
								dot={{
									r: 2.5,
									strokeWidth: 0,
									fill: "var(--primary)",
									fillOpacity: 0.85,
								}}
							/>
						</AreaChart>
					</ChartBox>
				</div>
			</div>
		</Panel>
	)
}