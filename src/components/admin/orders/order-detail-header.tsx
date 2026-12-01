import { ORDER_STATUS_CLASS, ORDER_STATUS_LABEL } from "@/components/admin/status"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

import { formatOrderWhen } from "./order-detail-format"
import { OrderDetailStatusRail } from "./order-detail-status-rail"
import type { OrderDetailForAdmin } from "./types"

export function OrderDetailHeader({ detail }: { detail: OrderDetailForAdmin }) {
	return (
		<header className="flex flex-col gap-4 border border-border bg-card px-4 py-4 shadow-[inset_0_1px_0_color-mix(in_oklch,var(--foreground)_5%,transparent)] sm:px-5">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div className="flex min-w-0 flex-col gap-2">
					<div className="flex flex-wrap items-center gap-2">
						<h1 className="font-heading text-xl tracking-tight text-foreground tabular-nums">
							{detail.orderNumber}
						</h1>
						<Badge
							variant="secondary"
							className={cn("font-medium", ORDER_STATUS_CLASS[detail.status])}
						>
							{ORDER_STATUS_LABEL[detail.status]}
						</Badge>
					</div>
					<p className="text-[11px] text-muted-foreground">
						Updated {formatOrderWhen(detail.updatedAt)}
					</p>
				</div>
			</div>
			<OrderDetailStatusRail status={detail.status} />
		</header>
	)
}