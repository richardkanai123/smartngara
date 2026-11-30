import {
	CaretRight,
	CheckCircle,
	Package,
	Receipt,
	Spinner,
	Truck,
	XCircle,
} from "@phosphor-icons/react/dist/ssr"
import type { Icon } from "@phosphor-icons/react"
import { formatDistanceToNowStrict } from "date-fns"
import Link from "next/link"

import { cn } from "@/lib/utils"

import { ORDER_STATUS_LABEL } from "../status"
import { Panel, PanelEmpty } from "./panel"
import type { ActivityRow } from "./types"

const STATUS_ICON: Record<string, { icon: Icon; className: string }> = {
	pending: { icon: Receipt, className: "text-primary" },
	processing: { icon: Spinner, className: "text-primary" },
	"ready-for-pickup": { icon: Package, className: "text-status-working" },
	"in-transit": { icon: Truck, className: "text-primary" },
	"on-delivery": { icon: Truck, className: "text-primary" },
	delivered: { icon: CheckCircle, className: "text-status-working" },
	cancelled: { icon: XCircle, className: "text-status-down" },
}

export function ActivityFeed({ items }: { items: ActivityRow[] }) {
	return (
		<Panel title="Recent activity" href="/admin/orders">
			{items.length === 0 ? (
				<PanelEmpty>
					<p>Order updates will show up here.</p>
				</PanelEmpty>
			) : (
				<ol className="flex flex-col pb-2">
					{items.map((item) => {
						const { icon: StatusIcon, className } = STATUS_ICON[item.status] ?? STATUS_ICON.pending
						return (
							<li key={item.id} className="border-t border-border first:border-t-0">
								<Link
									href={`/admin/orders/${item.id}`}
									aria-label={`Open order ${item.orderNumber}`}
									className="flex w-full items-start gap-3 px-4 py-3 transition-colors duration-150 ease-out hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none"
								>
									<span className="flex size-8 shrink-0 items-center justify-center border border-border bg-muted/50">
										<StatusIcon className={cn("size-4", className)} weight="duotone" />
									</span>
									<div className="min-w-0 flex-1">
										<p className="truncate text-xs font-medium">Order {item.orderNumber}</p>
										<p className="truncate text-[11px] text-muted-foreground">
											{ORDER_STATUS_LABEL[item.status] ?? item.status}
										</p>
									</div>
									<time
										dateTime={new Date(item.updatedAt).toISOString()}
										className="shrink-0 pt-0.5 text-[10px] text-muted-foreground tabular-nums"
									>
										{formatDistanceToNowStrict(item.updatedAt, { addSuffix: true })}
									</time>
									<CaretRight className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
								</Link>
							</li>
						)
					})}
				</ol>
			)}
		</Panel>
	)
}
