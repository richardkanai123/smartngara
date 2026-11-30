"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useQuery } from "convex/react"
import { format } from "date-fns"
import Link from "next/link"
import type { ReactNode } from "react"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { ORDER_STATUS_CLASS, ORDER_STATUS_LABEL } from "@/components/admin/status"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { OrderDetailAssignments } from "./order-detail-assignments"
import type { OrderDetailForAdmin } from "./types"

function formatMoney(amount: number | null) {
	if (amount === null) return null
	return amount.toLocaleString(undefined, {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	})
}

function formatWhen(ts: number) {
	return format(ts, "d MMM yyyy, HH:mm")
}

type FactRow = { term: string; detail: ReactNode; mono?: boolean }

function FactSheet({ rows }: { rows: FactRow[] }) {
	if (rows.length === 0) return null
	return (
		<dl className="mx-4 mb-4 divide-y divide-border border-y border-border text-xs">
			{rows.map((row) => (
				<div key={row.term} className="flex justify-between gap-4 py-3">
					<dt className="shrink-0 text-muted-foreground">{row.term}</dt>
					<dd
						className={cn(
							"min-w-0 text-right font-medium",
							row.mono ? "tabular-nums" : "",
						)}
					>
						{row.detail}
					</dd>
				</div>
			))}
		</dl>
	)
}

function OrderDetailSidebar({ detail }: { detail: OrderDetailForAdmin }) {
	const orderFee = formatMoney(detail.orderFee)
	const ironingFee = formatMoney(detail.ironingFee)
	const showBilling = orderFee != null || ironingFee != null

	const fulfillmentRows: FactRow[] = [
		{ term: "Handled by", detail: detail.staff?.name ?? "Unknown" },
		{
			term: "Staging rack",
			detail: detail.rack ? `${detail.rack.label} (${detail.rack.location})` : "Not staged",
		},
		{ term: "Pickup", detail: detail.requiresLogistics ? "Logistics" : "Counter" },
		{ term: "Ironing", detail: detail.ironing ? "Yes" : "No" },
	]
	if (detail.weight != null) {
		fulfillmentRows.push({ term: "Weight", detail: `${detail.weight} kg`, mono: true })
	}

	const billingRows: FactRow[] = []
	if (orderFee != null) billingRows.push({ term: "Order fee", detail: orderFee, mono: true })
	if (ironingFee != null) billingRows.push({ term: "Ironing fee", detail: ironingFee, mono: true })

	const timelineRows: FactRow[] = [
		{ term: "Created", detail: formatWhen(detail.createdAt), mono: true },
		{ term: "Updated", detail: formatWhen(detail.updatedAt), mono: true },
	]
	if (detail.completedAt != null) {
		timelineRows.push({ term: "Completed", detail: formatWhen(detail.completedAt), mono: true })
	}
	if (detail.cancelledAt != null) {
		timelineRows.push({ term: "Cancelled", detail: formatWhen(detail.cancelledAt), mono: true })
	}

	return (
		<div className="flex flex-col gap-4">
			<Panel title="Customer" meta={detail.client?.isWalkIn ? "Walk-in" : undefined}>
				<div className="flex flex-col gap-1 px-4 pb-4">
					<p className="text-sm font-semibold">{detail.client?.name ?? "Unknown client"}</p>
					{detail.client?.phone ? (
						<p className="text-xs text-muted-foreground">{detail.client.phone}</p>
					) : (
						<p className="text-xs text-muted-foreground">No phone on file</p>
					)}
					{detail.client?.email ? (
						<p className="truncate text-xs text-muted-foreground">{detail.client.email}</p>
					) : null}
				</div>
			</Panel>

			<Panel title="Fulfillment">
				<FactSheet rows={fulfillmentRows} />
			</Panel>

			{showBilling ? (
				<Panel title="Charges">
					<FactSheet rows={billingRows} />
				</Panel>
			) : null}

			<Panel title="Timeline">
				<FactSheet rows={timelineRows} />
				{detail.cancelledReason ? (
					<p className="mx-4 mb-4 text-xs leading-relaxed text-muted-foreground">
						Reason: {detail.cancelledReason}
					</p>
				) : null}
			</Panel>
		</div>
	)
}

function OrderDetailMain({ detail }: { detail: OrderDetailForAdmin }) {
	const itemCount = detail.items.reduce((sum, item) => sum + item.quantity, 0)

	return (
		<div className="flex min-w-0 flex-col gap-4">
			<Panel title="Line items" meta={`${itemCount} item${itemCount === 1 ? "" : "s"}`}>
				{detail.items.length === 0 ? (
					<PanelEmpty>
						<p>No line items.</p>
					</PanelEmpty>
				) : (
					<ul className="flex flex-col px-4 pb-2">
						{detail.items.map((item, index) => (
							<li
								key={`${item.name}-${index}`}
								className="grid gap-1 border-t border-border py-3 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_auto]"
							>
								<div className="min-w-0">
									<p className="text-xs font-semibold">{item.name}</p>
									{item.notes ? (
										<p className="text-[11px] text-muted-foreground">{item.notes}</p>
									) : null}
								</div>
								<p className="text-xs tabular-nums sm:text-right">Qty {item.quantity}</p>
							</li>
						))}
					</ul>
				)}
				{detail.instructions ? (
					<>
						<Separator />
						<div className="flex flex-col gap-1 px-4 py-4">
							<p className="text-[11px] font-medium text-muted-foreground">Counter notes</p>
							<p className="text-xs leading-relaxed text-foreground">{detail.instructions}</p>
						</div>
					</>
				) : null}
			</Panel>

			<OrderDetailAssignments order={detail} />
		</div>
	)
}

function DetailSkeleton() {
	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<Skeleton className="h-4 w-24" />
			<Skeleton className="h-10 w-56" />
			<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] xl:grid-cols-[minmax(0,1fr)_22rem]">
				<div className="flex flex-col gap-4">
					<Skeleton className="h-48 w-full" />
					<Skeleton className="h-64 w-full" />
				</div>
				<div className="flex flex-col gap-4">
					<Skeleton className="h-36 w-full" />
					<Skeleton className="h-44 w-full" />
					<Skeleton className="h-32 w-full" />
				</div>
			</div>
		</div>
	)
}

export function AdminOrderDetailPage({ orderId }: { orderId: string }) {
	const detail = useQuery(api.lib.orders.getOrderDetailForAdmin, {
		orderId: orderId as Id<"orders">,
	})

	if (detail === undefined) {
		return <DetailSkeleton />
	}

	if (detail === null) {
		return (
			<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
				<AdminBackLink href="/admin/orders" label="Orders" />
				<PanelEmpty>
					<p>Order not found.</p>
					<Link
						href="/admin/orders"
						className="text-xs text-primary underline-offset-4 transition-colors hover:underline"
					>
						Back to orders
					</Link>
				</PanelEmpty>
			</div>
		)
	}

	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin/orders" label="Orders" />

			<header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex flex-col gap-2">
					<div className="flex flex-wrap items-center gap-2">
						<h1 className="font-heading text-xl tracking-tight text-foreground tabular-nums">
							{detail.orderNumber}
						</h1>
						<Badge
							variant="secondary"
							className={cn(
								"font-medium",
								ORDER_STATUS_CLASS[detail.status] ?? "text-foreground",
							)}
						>
							{ORDER_STATUS_LABEL[detail.status] ?? detail.status}
						</Badge>
					</div>
					<p className="text-[11px] text-muted-foreground">
						Last updated {formatWhen(detail.updatedAt)}
					</p>
				</div>
			</header>

			<div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] xl:grid-cols-[minmax(0,1fr)_22rem]">
				<OrderDetailMain detail={detail} />
				<OrderDetailSidebar detail={detail} />
			</div>
		</div>
	)
}