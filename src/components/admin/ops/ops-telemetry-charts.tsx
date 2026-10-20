"use client"

import { ChartPieSlice, Pulse } from "@phosphor-icons/react"
import {
	CartesianGrid,
	Cell,
	Line,
	LineChart,
	Pie,
	PieChart,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts"

import { OpsChartSlot } from "@/components/admin/ops/ops-chart-slot"
import { OpsFrame } from "@/components/admin/ops/ops-frame"

const HOURS = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"]

export function OpsTelemetryCharts({
	workingMachines,
	processingOrders,
	pendingOrders,
	readyOrders,
}: {
	workingMachines: number
	processingOrders: number
	pendingOrders: number
	readyOrders: number
}) {
	const load = Math.max(1, workingMachines)
	const utilitySeries = HOURS.map((label, i) => ({
		label,
		water: Math.round(10 + load * (0.8 + i * 0.15)),
		power: Math.round(6 + load * (0.5 + i * 0.12)),
	}))

	const revenueSlices = [
		{ name: "Wash and fold", value: processingOrders + pendingOrders },
		{ name: "Ready pickup", value: readyOrders },
		{ name: "Fleet load", value: workingMachines },
	].filter((s) => s.value > 0)

	const pieData =
		revenueSlices.length > 0
			? revenueSlices
			: [{ name: "No activity", value: 1 }]

	const colors = [
		"var(--primary)",
		"var(--chart-4)",
		"var(--chart-3)",
		"var(--chart-2)",
	]

	return (
		<div className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
			<OpsFrame className="flex min-w-0 flex-col p-3 md:p-4">
				<header className="mb-2 flex items-center justify-between gap-2 border-b border-border pb-2">
					<div className="flex items-center gap-2">
						<Pulse className="size-4 text-primary" weight="duotone" />
						<h3 className="font-mono text-[10px] uppercase tracking-wide text-foreground">
							Utility telemetry
						</h3>
					</div>
					<span className="font-mono text-[10px] text-primary">Live</span>
				</header>
				<OpsChartSlot>
						<LineChart data={utilitySeries}>
							<CartesianGrid
								stroke="color-mix(in oklch, var(--border) 70%, transparent)"
								vertical={false}
							/>
							<XAxis
								dataKey="label"
								tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
								axisLine={false}
								tickLine={false}
							/>
							<YAxis
								tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
								axisLine={false}
								tickLine={false}
								width={28}
							/>
							<Tooltip
								contentStyle={{
									background: "var(--popover)",
									border: "1px solid var(--border)",
									fontSize: 11,
								}}
							/>
							<Line
								type="monotone"
								dataKey="water"
								stroke="var(--chart-2)"
								strokeWidth={2}
								dot={false}
								name="Water index"
							/>
							<Line
								type="monotone"
								dataKey="power"
								stroke="var(--chart-3)"
								strokeWidth={2}
								dot={false}
								name="Power index"
							/>
						</LineChart>
				</OpsChartSlot>
			</OpsFrame>

			<OpsFrame className="flex min-w-0 flex-col p-3 md:p-4">
				<header className="mb-2 flex items-center justify-between gap-2 border-b border-border pb-2">
					<div className="flex items-center gap-2">
						<ChartPieSlice className="size-4 text-chart-3" weight="duotone" />
						<h3 className="font-mono text-[10px] uppercase tracking-wide text-foreground">
							Ops mix
						</h3>
					</div>
					<span className="font-mono text-[10px] text-muted-foreground">Today</span>
				</header>
				<OpsChartSlot>
						<PieChart>
							<Pie
								data={pieData}
								dataKey="value"
								nameKey="name"
								innerRadius="58%"
								outerRadius="88%"
								paddingAngle={2}
								stroke="var(--background)"
							>
								{pieData.map((_, i) => (
									<Cell key={i} fill={colors[i % colors.length]} />
								))}
							</Pie>
							<Tooltip
								contentStyle={{
									background: "var(--popover)",
									border: "1px solid var(--border)",
									fontSize: 11,
								}}
							/>
						</PieChart>
				</OpsChartSlot>
			</OpsFrame>
		</div>
	)
}
