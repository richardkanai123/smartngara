import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

import { MachineFigure } from "../art/machine-figure"
import { PersonFigure } from "../art/person-art"
import { type StatusTone, TONE_BG } from "../status"
import { panelClass } from "./panel"
import type { OpsOverview } from "./types"

type Breakdown = { label: string; value: number; tone?: StatusTone }

function SummaryCard({
	href,
	figure,
	label,
	value,
	caption,
	breakdown,
}: {
	href: string
	figure: ReactNode
	label: string
	value: number
	caption: string
	breakdown: Breakdown[]
}) {
	return (
		<Link
			href={href}
			className={cn(
				panelClass,
				"group flex flex-col gap-4 p-4 transition-colors duration-200 hover:border-primary/40 focus-visible:border-ring focus-visible:outline-none",
			)}
		>
			<div className="flex items-center gap-4">
				<div className="size-14 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-translate-y-0.5">
					{figure}
				</div>
				<div className="min-w-0">
					<p className="text-xs font-medium text-muted-foreground">{label}</p>
					<p className="text-3xl leading-none font-semibold tracking-tight tabular-nums">{value}</p>
					<p className="mt-1 text-[11px] text-muted-foreground">{caption}</p>
				</div>
			</div>
			<dl className="mt-auto grid grid-cols-3 divide-x divide-border border-t border-border pt-3">
				{breakdown.map((item) => (
					<div key={item.label} className="flex min-w-0 flex-col-reverse justify-end gap-1 px-2.5 first:pl-0 last:pr-0">
						<dt className="flex min-w-0 items-start gap-1.5 text-[11px] leading-tight text-muted-foreground">
							{item.tone ? <span aria-hidden className={cn("mt-1 size-1.5 shrink-0", TONE_BG[item.tone])} /> : null}
							<span className="min-w-0">{item.label}</span>
						</dt>
						<dd className="text-sm leading-none font-semibold tabular-nums">{item.value}</dd>
					</div>
				))}
			</dl>
		</Link>
	)
}

export function SummaryCards({ data }: { data: OpsOverview }) {
	const { machineCounts, orderCounts } = data
	const staffOnDuty = data.staff.filter((s) => s.status === "on-duty").length
	const courierCount = (status: string) => data.couriers.filter((c) => c.status === status).length
	const onRoute = courierCount("in-transit") + courierCount("on-delivery")
	const couriersOff = courierCount("off-duty")
	const outForDelivery = orderCounts.inTransit + orderCounts.onDelivery
	const activeOrders = orderCounts.pending + orderCounts.processing + orderCounts.readyForPickup + outForDelivery

	return (
		<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<SummaryCard
				href="/admin/machines"
				figure={<MachineFigure status={machineCounts.unavailable > 0 ? "unavailable" : "working"} />}
				label="Machines"
				value={data.machines.length}
				caption="In the fleet"
				breakdown={[
					{ label: "Running", value: machineCounts.working, tone: "working" },
					{ label: "Idle", value: machineCounts.idle, tone: "idle" },
					{ label: "Out of order", value: machineCounts.unavailable, tone: "down" },
				]}
			/>
			<SummaryCard
				href="/admin/orders"
				figure={<Image src="/orders.svg" alt="" width={56} height={56} unoptimized className="size-full" />}
				label="Active orders"
				value={activeOrders}
				caption="Not yet delivered"
				breakdown={[
					{ label: "In process", value: orderCounts.pending + orderCounts.processing },
					{ label: "Ready", value: orderCounts.readyForPickup },
					{ label: "Delivery", value: outForDelivery },
				]}
			/>
			<SummaryCard
				href="/admin/staff"
				figure={<PersonFigure kind="staff" />}
				label="Staff"
				value={staffOnDuty}
				caption="On duty now"
				breakdown={[
					{ label: "On duty", value: staffOnDuty },
					{ label: "Off duty", value: data.staff.length - staffOnDuty },
					{ label: "Roster", value: data.staff.length },
				]}
			/>
			<SummaryCard
				href="/admin/couriers"
				figure={<PersonFigure kind="courier" />}
				label="Couriers"
				value={data.couriers.length - couriersOff}
				caption="On duty now"
				breakdown={[
					{ label: "Available", value: courierCount("available") },
					{ label: "On route", value: onRoute },
					{ label: "Off duty", value: couriersOff },
				]}
			/>
		</div>
	)
}
