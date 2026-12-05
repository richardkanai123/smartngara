"use client"

import { api } from "@convex/_generated/api"
import { useQuery } from "convex/react"
import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

import { ActivityFeed } from "@/components/admin/dashboard/activity-feed"
import { MachineStatusPanel } from "@/components/admin/dashboard/machine-status-panel"
import { OrdersOverview } from "@/components/admin/dashboard/orders-overview"
import { panelClass } from "@/components/admin/dashboard/panel"
import { CourierPanel, StaffPanel } from "@/components/admin/dashboard/people-panels"
import { SummaryCards } from "@/components/admin/dashboard/summary-cards"

function DashboardGrid({
	cards,
	machines,
	orders,
	people,
	rail,
	className,
}: Record<"cards" | "machines" | "orders" | "people" | "rail", ReactNode> & { className?: string }) {
	return (
		<div
			className={cn(
				"mx-auto grid w-full max-w-[1680px] gap-4 p-4 md:p-6 xl:grid-cols-[minmax(0,1fr)_17.5rem]",
				className,
			)}
		>
			<div className="flex min-w-0 flex-col gap-4">
				{cards}
				{machines}
				{orders}
				<div className="grid grid-cols-1 gap-4 md:grid-cols-2">{people}</div>
			</div>
			<aside className="min-w-0 content-start xl:sticky xl:top-4 xl:self-start">{rail}</aside>
		</div>
	)
}

function Block({ className }: { className: string }) {
	return <div className={cn(panelClass, "animate-pulse bg-muted/40", className)} />
}

export function DashboardSkeleton() {
	return (
		<DashboardGrid
			cards={
				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
					{Array.from({ length: 4 }, (_, i) => (
						<Block key={i} className="h-[4.75rem]" />
					))}
				</div>
			}
			machines={<Block className="h-80" />}
			orders={<Block className="h-52" />}
			people={
				<>
					<Block className="h-64" />
					<Block className="h-64" />
				</>
			}
			rail={<Block className="h-96" />}
		/>
	)
}

export function AdminDashboard() {
	const data = useQuery(api.lib.adminDashboard.getOpsOverview)

	if (data === undefined) {
		return <DashboardSkeleton />
	}

	if (data === null) {
		return (
			<div className="p-6 text-sm text-muted-foreground">You need an admin account to view this dashboard.</div>
		)
	}

	return (
		<DashboardGrid
			className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-300"
			cards={<SummaryCards data={data} />}
			machines={<MachineStatusPanel machines={data.machines} />}
			orders={<OrdersOverview data={data} />}
			people={
				<>
					<StaffPanel staff={data.staff} />
					<CourierPanel couriers={data.couriers} />
				</>
			}
			rail={<ActivityFeed items={data.recentActivity} />}
		/>
	)
}