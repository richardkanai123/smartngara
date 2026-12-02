import { ArrowRight } from "@phosphor-icons/react"
import Link from "next/link"

import {
	ORDER_STATUS_CLASS,
	ORDER_STATUS_LABEL,
	type OrderStatus,
} from "@/components/admin/status"
import { cn } from "@/lib/utils"

export type FleetSheetOrderRow = {
	id: string
	orderNumber: string
	status: OrderStatus
}

export function FleetSheetOrderLinks({
	orders,
	emptyMessage,
	capacityLabel,
	title = "Orders on this rack",
}: {
	orders: FleetSheetOrderRow[]
	emptyMessage: string
	capacityLabel?: string
	title?: string
}) {
	return (
		<section className="flex flex-col gap-3">
			<div className="flex items-baseline justify-between gap-3">
				<h2 className="text-xs font-semibold tracking-tight text-foreground">{title}</h2>
				{capacityLabel ? (
					<p className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
						{capacityLabel}
					</p>
				) : null}
			</div>
			{orders.length === 0 ? (
				<p className="border border-dashed border-border px-3 py-4 text-xs text-muted-foreground">
					{emptyMessage}
				</p>
			) : (
				<ul className="divide-y divide-border border border-border">
					{orders.map((order) => (
						<li key={order.id}>
							<Link
								href={`/admin/orders/${order.id}`}
								className="group flex items-center justify-between gap-3 px-3 py-3 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
							>
								<div className="min-w-0">
									<p className="truncate font-mono text-sm font-semibold tabular-nums text-foreground">
										{order.orderNumber}
									</p>
									<p
										className={cn(
											"mt-0.5 text-[11px] font-medium",
											ORDER_STATUS_CLASS[order.status],
										)}
									>
										{ORDER_STATUS_LABEL[order.status]}
									</p>
								</div>
								<ArrowRight
									className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transform-none"
									aria-hidden
								/>
							</Link>
						</li>
					))}
				</ul>
			)}
		</section>
	)
}

export function FleetSheetSingleOrderLink({
	order,
	emptyMessage,
	title = "Current order",
}: {
	order: FleetSheetOrderRow | null
	emptyMessage: string
	title?: string
}) {
	return (
		<section className="flex flex-col gap-3">
			<h2 className="text-xs font-semibold tracking-tight text-foreground">{title}</h2>
			{!order ? (
				<p className="border border-dashed border-border px-3 py-4 text-xs text-muted-foreground">
					{emptyMessage}
				</p>
			) : (
				<Link
					href={`/admin/orders/${order.id}`}
					className="group flex items-center justify-between gap-3 border border-border px-3 py-3 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
				>
					<div className="min-w-0">
						<p className="truncate font-mono text-sm font-semibold tabular-nums text-foreground">
							{order.orderNumber}
						</p>
						<p
							className={cn(
								"mt-0.5 text-[11px] font-medium",
								ORDER_STATUS_CLASS[order.status],
							)}
						>
							{ORDER_STATUS_LABEL[order.status]}
						</p>
					</div>
					<ArrowRight
						className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transform-none"
						aria-hidden
					/>
				</Link>
			)}
		</section>
	)
}