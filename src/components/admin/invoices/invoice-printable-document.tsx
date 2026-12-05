import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"

import { DELIVERY_KIND_LABEL } from "@/components/admin/status"
import { cn } from "@/lib/utils"

import {
	formatInvoiceDate,
	formatInvoiceDateTime,
	formatInvoiceMoney,
} from "./invoice-detail-format"
import type { InvoiceDetailForAdmin } from "./types"

type InvoicePaymentStatus = InvoiceDetailForAdmin["status"]

type InvoicePrintableDocumentProps = {
	detail: InvoiceDetailForAdmin
	className?: string
}

function MetaField({
	label,
	children,
	className,
}: {
	label: string
	children: ReactNode
	className?: string
}) {
	return (
		<div className={cn("text-sm", className)}>
			<p className="text-[11px] font-medium text-muted-foreground">{label}</p>
			<div className="mt-0.5 font-medium text-foreground">{children}</div>
		</div>
	)
}

function TotalsRow({
	label,
	amount,
	emphasis,
}: {
	label: string
	amount: number
	emphasis?: boolean
}) {
	if (amount === 0) return null
	return (
		<div className="flex items-baseline justify-between gap-6 text-sm">
			<span className={emphasis ? "font-semibold text-foreground" : "text-muted-foreground"}>
				{label}
			</span>
			<span
				className={cn(
					"shrink-0 tabular-nums",
					emphasis ? "font-semibold text-foreground" : "font-medium",
				)}
			>
				{formatInvoiceMoney(amount)}
			</span>
		</div>
	)
}

function PaymentStatusStamp({ status }: { status: InvoicePaymentStatus }) {
	const isPaid = status === "paid"
	const label = isPaid ? "PAID" : "PENDING"
	const ink = isPaid
		? "border-status-working/75 text-status-working"
		: "border-[color-mix(in_oklch,var(--status-idle)_65%,var(--foreground))] text-[color-mix(in_oklch,var(--status-idle)_80%,var(--foreground))]"

	return (
		<div
			className="inline-flex shrink-0 -rotate-12 print:rotate-[-10deg] motion-reduce:rotate-0"
			role="img"
			aria-label={`Payment status: ${label}`}
		>
			<div
				className={cn(
					"relative overflow-hidden rounded-xs border-[3px] border-double px-7 py-3.5",
					"shadow-[inset_0_0_28px_color-mix(in_oklch,currentColor_8%,transparent)]",
					ink,
				)}
			>
				<div
					className="pointer-events-none absolute inset-0 opacity-[0.22] mix-blend-multiply print:opacity-[0.18]"
					style={{
						backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
							'<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="4" stitchTiles="stitch"/></filter><rect width="120" height="120" filter="url(#n)" opacity="0.55"/></svg>',
						)}")`,
					}}
					aria-hidden
				/>
				<div
					className="pointer-events-none absolute inset-1 border border-current opacity-25"
					aria-hidden
				/>
				<p className="relative text-center font-heading text-[1.65rem] leading-none font-bold tracking-[0.28em] opacity-[0.88]">
					{label}
				</p>
				<p className="relative mt-2 text-center text-[7px] font-semibold tracking-[0.42em] uppercase opacity-60">
					Payment
				</p>
			</div>
		</div>
	)
}

export function InvoicePrintableDocument({ detail, className }: InvoicePrintableDocumentProps) {
	const logisticsLabel =
		detail.delivery?.kind != null
			? DELIVERY_KIND_LABEL[detail.delivery.kind]
			: detail.order.requiresLogistics
				? "Logistics"
				: "Shop pickup"

	const showAmountDue = detail.amountDue > 0 && detail.status !== "paid"

	return (
		<article
			className={cn(
				"invoice-print-sheet bg-card text-card-foreground",
				"border border-border shadow-[0_1px_0_color-mix(in_oklch,var(--foreground)_6%,transparent),0_12px_40px_-16px_color-mix(in_oklch,var(--foreground)_18%,transparent)]",
				"print:border-0 print:bg-white print:shadow-none",
				className,
			)}
			aria-label={`Invoice ${detail.invoiceNumber}`}
		>
			<div className="px-6 py-8 sm:px-10 sm:py-10 print:px-0 print:py-0">
				<header className="flex flex-col gap-8 border-b border-border pb-8 sm:flex-row sm:items-start sm:justify-between print:pb-6">
					<div className="flex items-center gap-3">
						<Image
							src="/rounded.png"
							alt=""
							width={44}
							height={44}
							className="size-11 shrink-0 print:size-9"
						/>
						<div>
							<p className="font-heading text-base font-semibold tracking-tight">Smart Ngara</p>
							<p className="text-[11px] text-muted-foreground">Laundry · POS</p>
						</div>
					</div>

					<div className="min-w-0 sm:text-right">
						<p className="font-heading text-[11px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
							Invoice
						</p>
						<p className="mt-1 font-mono text-lg font-semibold tracking-tight tabular-nums sm:text-xl">
							{detail.invoiceNumber}
						</p>
						<time
							dateTime={new Date(detail.createdAt).toISOString()}
							className="mt-1 block text-xs text-muted-foreground tabular-nums"
						>
							{formatInvoiceDate(detail.createdAt)}
						</time>
					</div>
				</header>

				<div className="mt-8 grid gap-8 sm:grid-cols-2 print:mt-6">
					<section aria-labelledby="invoice-bill-to">
						<h2
							id="invoice-bill-to"
							className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
						>
							Bill to
						</h2>
						<p className="mt-2 text-base font-semibold">{detail.client?.name ?? "Unknown client"}</p>
						{(detail.client?.phone || detail.client?.email) && (
							<p className="mt-1 text-sm text-muted-foreground">
								{[detail.client?.phone, detail.client?.email].filter(Boolean).join(" · ")}
							</p>
						)}
						{detail.client?.isWalkIn ? (
							<p className="mt-1 text-[11px] text-muted-foreground">Walk-in</p>
						) : null}
					</section>

					<section className="grid gap-4 sm:grid-cols-2">
						<MetaField label="Order">
							<Link
								href={`/admin/orders/${detail.order.id}`}
								className="font-mono tabular-nums underline-offset-2 transition-colors hover:text-primary hover:underline print:text-foreground print:no-underline"
							>
								{detail.order.orderNumber}
							</Link>
						</MetaField>
						<MetaField label="Fulfillment">{logisticsLabel}</MetaField>
						{detail.delivery?.deliveryAddress ? (
							<MetaField label="Deliver to" className="sm:col-span-2">
								<span className="text-pretty">{detail.delivery.deliveryAddress}</span>
							</MetaField>
						) : null}
					</section>
				</div>

				<div className="mt-8 print:mt-6">
					<h2 className="sr-only">Charges</h2>

					<div className="hidden sm:block">
						<table className="w-full border-collapse text-sm">
							<thead>
								<tr className="border-b border-foreground text-left text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
									<th scope="col" className="pb-2.5 pr-4 font-semibold">
										Item
									</th>
									<th scope="col" className="w-16 pb-2.5 pr-4 text-right font-semibold">
										Qty
									</th>
									<th scope="col" className="w-28 pb-2.5 pr-4 text-right font-semibold">
										Rate
									</th>
									<th scope="col" className="w-28 pb-2.5 text-right font-semibold">
										Amount
									</th>
								</tr>
							</thead>
							<tbody>
								{detail.lineItems.map((item, index) => (
									<tr key={`${item.name}-${index}`} className="border-b border-border align-top">
										<td className="py-3 pr-4">
											<p className="font-medium">{item.name}</p>
											{item.notes ? (
												<p className="mt-0.5 text-xs text-muted-foreground">{item.notes}</p>
											) : null}
										</td>
										<td className="py-3 pr-4 text-right tabular-nums">{item.quantity}</td>
										<td className="py-3 pr-4 text-right tabular-nums">
											{formatInvoiceMoney(item.unitPrice)}
										</td>
										<td className="py-3 text-right font-medium tabular-nums">
											{formatInvoiceMoney(item.lineTotal)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>

					<ul className="divide-y divide-border sm:hidden">
						{detail.lineItems.map((item, index) => (
							<li key={`${item.name}-${index}`} className="py-3">
								<div className="flex items-start justify-between gap-3">
									<div className="min-w-0">
										<p className="text-sm font-medium">{item.name}</p>
										<p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
											{item.quantity} × {formatInvoiceMoney(item.unitPrice)}
										</p>
										{item.notes ? (
											<p className="mt-1 text-[11px] text-muted-foreground">{item.notes}</p>
										) : null}
									</div>
									<p className="shrink-0 text-sm font-semibold tabular-nums">
										{formatInvoiceMoney(item.lineTotal)}
									</p>
								</div>
							</li>
						))}
					</ul>
				</div>

				<div className="mt-8 flex flex-col gap-8 print:mt-6 sm:flex-row sm:items-end sm:justify-between">
					<div className="flex justify-start pt-2 sm:max-w-[14rem] sm:pt-6">
						<PaymentStatusStamp status={detail.status} />
					</div>
					<div className="w-full max-w-sm space-y-2 border-t border-foreground pt-4 sm:shrink-0">
						<div className="flex items-baseline justify-between gap-6 text-sm">
							<span className="text-muted-foreground">Items</span>
							<span className="font-medium tabular-nums">
								{formatInvoiceMoney(detail.itemsSubtotal)}
							</span>
						</div>
						<TotalsRow label="Processing" amount={detail.processingFee} />
						<TotalsRow label="Ironing" amount={detail.ironingFee} />
						<TotalsRow label="Pickup" amount={detail.pickupFee} />
						<TotalsRow label="Delivery" amount={detail.deliveryFee} />
						<div className="flex items-baseline justify-between gap-6 border-t border-border pt-3">
							<span className="text-sm font-semibold">Total</span>
							<span className="font-heading text-2xl font-semibold tracking-tight tabular-nums">
								{formatInvoiceMoney(detail.totalAmount)}
							</span>
						</div>
						{showAmountDue ? (
							<div className="flex items-baseline justify-between gap-6 text-sm">
								<span className="font-medium text-muted-foreground">Amount due</span>
								<span className="font-semibold tabular-nums">{formatInvoiceMoney(detail.amountDue)}</span>
							</div>
						) : null}
					</div>
				</div>

				<footer className="mt-10 border-t border-border pt-5 text-[11px] leading-relaxed text-muted-foreground print:mt-8">
					<p>
						Issued by {detail.issuedBy?.name ?? "Staff"},{" "}
						<time dateTime={new Date(detail.createdAt).toISOString()}>
							{formatInvoiceDateTime(detail.createdAt)}
						</time>
						{detail.paidAt != null ? (
							<>
								{" "}
								· Paid{" "}
								<time dateTime={new Date(detail.paidAt).toISOString()}>
									{formatInvoiceDateTime(detail.paidAt)}
								</time>
							</>
						) : null}
					</p>
					{detail.paidAt == null ? (
						<p className="mt-2 text-foreground/75">
							Payment is due on collection unless agreed otherwise. Thank you for your business.
						</p>
					) : null}
				</footer>
			</div>
		</article>
	)
}