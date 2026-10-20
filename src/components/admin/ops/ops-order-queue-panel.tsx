"use client"

import { Receipt } from "@phosphor-icons/react"
import { useMemo, useState } from "react"

import { OpsFrame } from "@/components/admin/ops/ops-frame"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type OrderRow = {
	id: string
	orderNumber: string
	status: string
}

type Filter = "all" | "processing" | "ready"

function statusProgress(status: string) {
	switch (status) {
		case "pending":
			return 22
		case "processing":
			return 58
		case "ready-for-pickup":
			return 100
		default:
			return 40
	}
}

function statusTone(status: string) {
	if (status === "ready-for-pickup") return "text-chart-4"
	if (status === "processing") return "text-primary"
	return "text-muted-foreground"
}

export function OpsOrderQueuePanel({
	ongoing,
	ready,
	query,
	onQueryChange,
}: {
	ongoing: OrderRow[]
	ready: OrderRow[]
	query: string
	onQueryChange: (value: string) => void
}) {
	const [filter, setFilter] = useState<Filter>("all")

	const rows = useMemo(() => {
		const merged = [
			...ongoing.map((o) => ({ ...o, bucket: "processing" as const })),
			...ready.map((o) => ({ ...o, bucket: "ready" as const })),
		]
		const q = query.trim().toLowerCase()
		return merged.filter((o) => {
			if (filter === "processing" && o.bucket !== "processing") return false
			if (filter === "ready" && o.bucket !== "ready") return false
			if (!q) return true
			return (
				o.orderNumber.toLowerCase().includes(q) ||
				o.status.toLowerCase().includes(q)
			)
		})
	}, [ongoing, ready, filter, query])

	const filters: { id: Filter; label: string }[] = [
		{ id: "all", label: `All (${ongoing.length + ready.length})` },
		{ id: "processing", label: `In wash (${ongoing.length})` },
		{ id: "ready", label: `Ready (${ready.length})` },
	]

	return (
		<OpsFrame className="flex h-[min(520px,70dvh)] flex-col overflow-hidden">
			<header className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5 md:px-4">
				<div className="flex items-center gap-2">
					<Receipt className="size-4 text-primary" weight="duotone" />
					<h2 className="text-sm font-medium tracking-tight">POS live queue</h2>
				</div>
				<span className="font-mono text-[10px] text-primary">Live</span>
			</header>

			<div className="space-y-2 border-b border-border px-3 py-2.5 md:px-4">
				<Input
					value={query}
					onChange={(e) => onQueryChange(e.target.value)}
					placeholder="Search order or status…"
					className="h-8 text-xs"
				/>
				<div className="flex gap-1 overflow-x-auto pb-0.5">
					{filters.map((f) => (
						<button
							key={f.id}
							type="button"
							onClick={() => setFilter(f.id)}
							className={cn(
								"shrink-0 rounded-sm border px-2 py-1 font-mono text-[10px] transition active:scale-[0.98]",
								filter === f.id
									? "border-primary/40 bg-primary/10 text-primary"
									: "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
							)}
						>
							{f.label}
						</button>
					))}
				</div>
			</div>

			<ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 md:p-4">
				{rows.length === 0 ? (
					<li className="text-sm text-muted-foreground">No orders in this view.</li>
				) : (
					rows.map((o) => (
						<li
							key={o.id}
							className="rounded-sm border border-border bg-card/80 p-3 transition hover:border-primary/30"
						>
							<div className="flex items-center justify-between gap-2">
								<span className="font-mono text-[11px] font-medium text-primary">
									{o.orderNumber}
								</span>
								<span
									className={cn(
										"font-mono text-[9px] uppercase tracking-wide",
										statusTone(o.status),
									)}
								>
									{o.status.replace(/-/g, " ")}
								</span>
							</div>
							<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
								<div
									className="h-full rounded-full bg-primary transition-[width] duration-500"
									style={{ width: `${statusProgress(o.status)}%` }}
								/>
							</div>
						</li>
					))
				)}
			</ul>
		</OpsFrame>
	)
}
