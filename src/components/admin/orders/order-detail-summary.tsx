import { Panel } from "@/components/admin/dashboard/panel"

import { formatOrderMoney, formatOrderWhen } from "./order-detail-format"
import {
	OrderDetailFactRows,
	type OrderDetailFactRow,
} from "./order-detail-fact-rows"
import type { OrderDetailForAdmin } from "./types"

export function OrderDetailSummary({ detail }: { detail: OrderDetailForAdmin }) {
	const orderFee = formatOrderMoney(detail.orderFee)
	const ironingFee = formatOrderMoney(detail.ironingFee)
	const showBilling = orderFee != null || ironingFee != null

	const machineHistory =
		detail.machine?.title ??
		(detail.processedMachines.length > 0
			? detail.processedMachines.map((m) => m.title).join(", ")
			: null)

	const fulfillmentRows: OrderDetailFactRow[] = [
		{ term: "Handled by", detail: detail.staff?.name ?? "Unknown" },
		{
			term: detail.machine ? "Machine (active)" : "Machine",
			detail: machineHistory ?? "None",
		},
		{
			term: "Staging rack",
			detail: detail.rack ? `${detail.rack.label} · ${detail.rack.location}` : "Not staged",
		},
		{ term: "Pickup mode", detail: detail.requiresLogistics ? "Logistics" : "Counter" },
		{ term: "Ironing", detail: detail.ironing ? "Yes" : "No" },
	]
	if (detail.weight != null) {
		fulfillmentRows.push({ term: "Weight", detail: `${detail.weight} kg`, mono: true })
	}

	const billingRows: OrderDetailFactRow[] = []
	if (orderFee != null) billingRows.push({ term: "Order fee", detail: orderFee, mono: true })
	if (ironingFee != null) billingRows.push({ term: "Ironing fee", detail: ironingFee, mono: true })

	const timelineRows: OrderDetailFactRow[] = [
		{ term: "Created", detail: formatOrderWhen(detail.createdAt), mono: true },
		{ term: "Updated", detail: formatOrderWhen(detail.updatedAt), mono: true },
	]
	if (detail.completedAt != null) {
		timelineRows.push({ term: "Completed", detail: formatOrderWhen(detail.completedAt), mono: true })
	}
	if (detail.cancelledAt != null) {
		timelineRows.push({ term: "Cancelled", detail: formatOrderWhen(detail.cancelledAt), mono: true })
	}

	return (
		<Panel title="Order details">
			<div className="divide-y divide-border px-4 pb-4">
				<section className="py-4">
					<p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
						Customer
					</p>
					<div className="mt-2 flex flex-col gap-1">
						<div className="flex flex-wrap items-baseline justify-between gap-2">
							<p className="text-sm font-semibold">{detail.client?.name ?? "Unknown client"}</p>
							{detail.client?.isWalkIn ? (
								<span className="text-[10px] font-medium text-muted-foreground">Walk-in</span>
							) : null}
						</div>
						<p className="text-xs text-muted-foreground">
							{detail.client?.phone ?? "No phone"}
						</p>
						{detail.client?.email ? (
							<p className="truncate text-xs text-muted-foreground">{detail.client.email}</p>
						) : null}
					</div>
				</section>

				<section className="py-4">
					<p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
						Fulfillment
					</p>
					<div className="mt-2">
						<OrderDetailFactRows rows={fulfillmentRows} />
					</div>
				</section>

				{showBilling ? (
					<section className="py-4">
						<p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
							Charges
						</p>
						<div className="mt-2">
							<OrderDetailFactRows rows={billingRows} />
						</div>
					</section>
				) : null}

				<section className="py-4">
					<p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
						Timeline
					</p>
					<div className="mt-2">
						<OrderDetailFactRows rows={timelineRows} />
					</div>
					{detail.cancelledReason ? (
						<p className="mt-2 text-xs leading-relaxed text-muted-foreground">
							Reason: {detail.cancelledReason}
						</p>
					) : null}
				</section>
			</div>
		</Panel>
	)
}