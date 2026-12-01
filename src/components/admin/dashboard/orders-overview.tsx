"use client"

import { format, startOfDay, subDays } from "date-fns"
import { Area, AreaChart, Cell, Pie, PieChart, Tooltip, XAxis, YAxis } from "recharts"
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
		return { start: start.getTime(), label: format(start, "EEE"), date: format(start, "d MMM"), orders: 0 }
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
	const weekTotal = trend.reduce((sum, d) => sum + d.orders, 0)

	return (
		<Panel title="Orders overview" href="/admin/orders" className={className}>
			<div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-5 px-4 pb-4">
				<div className="relative aspect-square">
					<ChartBox className="absolute inset-0">
						<PieChart>
							<Pie
								data={total > 0 ? stages : [{ name: "None", value: 1, color: "var(--muted)" }]}
								dataKey="value"
								nameKey="name"
								innerRadius="72%"
								outerRadius="100%"
								paddingAngle={total > 0 ? 2 : 0}
								stroke="none"
								isAnimationActive={false}
							>
								{(total > 0 ? stages : [{ color: "var(--muted)" }]).map((s, i) => (
									<Cell key={i} fill={s.color} />
								))}
							</Pie>
						</PieChart>
					</ChartBox>
					<div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
						<span className="text-2xl leading-none font-semibold tabular-nums">{total}</span>
						<span className="mt-1 text-[10px] text-muted-foreground">active</span>
					</div>
				</div>

				<ul className="flex flex-col gap-2.5 text-xs">
					{stages.map((stage) => (
						<li key={stage.name} className="flex items-center gap-2.5">
							<span aria-hidden className="size-2.5 shrink-0" style={{ background: stage.color }} />
							<span className="flex-1 truncate">{stage.name}</span>
							<span className="font-semibold tabular-nums">{stage.value}</span>
							<span className="w-9 text-right text-muted-foreground tabular-nums">
								{total > 0 ? Math.round((stage.value / total) * 100) : 0}%
							</span>
						</li>
					))}
				</ul>
			</div>

			<div className="mt-auto border-t border-border px-4 pt-3 pb-2">
				<div className="flex items-baseline justify-between gap-2">
					<p className="text-xs font-medium">New orders, last 7 days</p>
					<p className="text-[11px] text-muted-foreground tabular-nums">{weekTotal} total</p>
				</div>
				<ChartBox className="h-32">
					<AreaChart data={trend} margin={{ top: 12, right: 4, bottom: 0, left: 4 }}>
						<defs>
							<linearGradient id="orders-trend-fill" x1="0" y1="0" x2="0" y2="1">
								<stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
								<stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
							</linearGradient>
						</defs>
						<XAxis
							dataKey="label"
							axisLine={false}
							tickLine={false}
							tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
							interval={0}
							padding={{ left: 14, right: 14 }}
						/>
						<YAxis hide allowDecimals={false} domain={[0, (max: number) => Math.max(4, max)]} />
						<Tooltip
							cursor={{ stroke: "var(--border)" }}
							contentStyle={TOOLTIP_STYLE}
							labelFormatter={(_, payload) => payload?.[0]?.payload?.date ?? ""}
							formatter={(value) => [value, "Orders"]}
						/>
						<Area
							type="monotone"
							dataKey="orders"
							stroke="var(--primary)"
							strokeWidth={2}
							fill="url(#orders-trend-fill)"
							activeDot={{ r: 3, strokeWidth: 0, fill: "var(--primary)" }}
							dot={false}
						/>
					</AreaChart>
				</ChartBox>
			</div>
		</Panel>
	)
}
