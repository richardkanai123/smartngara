import {
	ORDER_STATUS_CLASS,
	ORDER_STATUS_LABEL,
	ORDER_STATUS_SURFACE,
} from "@/components/admin/status"
import { panelClass } from "@/components/admin/dashboard/panel"
import { cn } from "@/lib/utils"

import { formatOrderWhen } from "./order-detail-format"
import { OrderDetailStatusRail } from "./order-detail-status-rail"
import type { OrderDetailForAdmin } from "./types"

export function OrderDetailHeader({ detail }: { detail: OrderDetailForAdmin }) {
	return (
		<header
			className={cn(
				panelClass,
				"motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)]",
			)}
		>
			<div className="flex flex-col gap-4 px-4 py-4 sm:px-5 sm:py-5">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
					<div className="flex min-w-0 flex-col gap-1.5">
						<h1 className="font-heading text-xl leading-none tracking-tight text-foreground sm:text-2xl tabular-nums">
							{detail.orderNumber}
						</h1>
						<time
							dateTime={new Date(detail.updatedAt).toISOString()}
							className="font-mono text-[11px] leading-relaxed text-muted-foreground"
						>
							Updated {formatOrderWhen(detail.updatedAt)}
						</time>
					</div>
					<p
						className={cn(
							"inline-flex h-6 w-fit max-w-full shrink-0 items-center self-start border px-2.5 text-[10px] font-semibold tracking-[0.04em] uppercase",
							ORDER_STATUS_SURFACE[detail.status],
							ORDER_STATUS_CLASS[detail.status],
						)}
					>
						{ORDER_STATUS_LABEL[detail.status]}
					</p>
				</div>
				<div className="border-t border-border pt-4">
					<OrderDetailStatusRail status={detail.status} />
				</div>
			</div>
		</header>
	)
}