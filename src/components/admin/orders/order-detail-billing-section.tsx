"use client"

import { api } from "@convex/_generated/api"
import { useMutation } from "convex/react"
import { useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import Link from "next/link"

import { Panel } from "@/components/admin/dashboard/panel"
import { Button } from "@/components/ui/button"
import { FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

import {
	DELIVERY_KIND_LABEL,
	needsPickupLeg,
	needsReturnDelivery,
} from "./order-assignment-helpers"
import { formatOrderMoney } from "./order-detail-format"
import type { OrderDetailForAdmin } from "./types"

const ZERO_TOTAL_WITH_LINE_ITEMS_ERROR =
	"Invoice total cannot be zero when the order has line items. Enter unit prices or fees."

function parseMoneyInput(raw: string): number | null {
	const trimmed = raw.trim()
	if (trimmed.length === 0) return 0
	const value = Number(trimmed)
	if (!Number.isFinite(value) || value < 0) return null
	return value
}

type OrderDetailBillingSectionProps = {
	detail: OrderDetailForAdmin
}

export function OrderDetailBillingSection({ detail }: OrderDetailBillingSectionProps) {
	const issueInvoice = useMutation(api.lib.invoices.issueInvoiceForOrder)
	const closed =
		detail.status === "cancelled" ||
		detail.status === "delivered" ||
		detail.status === "ready-for-pickup" ||
		detail.status === "on-delivery"

	const canIssue =
		!detail.invoice &&
		!closed &&
		(detail.status === "pending" ||
			detail.status === "processing" ||
			detail.status === "in-transit")

	const deliveryKind = detail.delivery?.kind
	const showPickupFee =
		detail.requiresLogistics &&
		deliveryKind !== undefined &&
		needsPickupLeg(deliveryKind)
	const showDeliveryFee =
		detail.requiresLogistics &&
		deliveryKind !== undefined &&
		needsReturnDelivery(deliveryKind)

	const [unitPrices, setUnitPrices] = useState(() =>
		detail.items.map((item) =>
			item.unitPrice != null ? String(item.unitPrice) : "",
		),
	)
	const [processingFee, setProcessingFee] = useState(
		detail.orderFee != null ? String(detail.orderFee) : "",
	)
	const [ironingFee, setIroningFee] = useState(
		detail.ironingFee != null ? String(detail.ironingFee) : "",
	)
	const [pickupFee, setPickupFee] = useState(
		detail.delivery?.pickupFee != null ? String(detail.delivery.pickupFee) : "",
	)
	const [deliveryFee, setDeliveryFee] = useState(
		detail.delivery?.deliveryFee != null ? String(detail.delivery.deliveryFee) : "",
	)
	const [submitting, setSubmitting] = useState(false)
	const lockRef = useRef(false)

	const draftTotal = useMemo(() => {
		if (!canIssue) return null
		let itemsSubtotal = 0
		for (let i = 0; i < detail.items.length; i++) {
			const unit = parseMoneyInput(unitPrices[i] ?? "")
			if (unit === null) return null
			itemsSubtotal += detail.items[i]!.quantity * unit
		}
		const processing = parseMoneyInput(processingFee)
		const ironing = detail.ironing ? parseMoneyInput(ironingFee) : 0
		const pickup = showPickupFee ? parseMoneyInput(pickupFee) : 0
		const delivery = showDeliveryFee ? parseMoneyInput(deliveryFee) : 0
		if (processing === null || ironing === null || pickup === null || delivery === null) {
			return null
		}
		return itemsSubtotal + processing + ironing + pickup + delivery
	}, [
		canIssue,
		detail.items,
		detail.ironing,
		unitPrices,
		processingFee,
		ironingFee,
		pickupFee,
		deliveryFee,
		showPickupFee,
		showDeliveryFee,
	])

	const zeroTotalWithLineItems =
		canIssue && detail.items.length > 0 && draftTotal !== null && draftTotal === 0

	async function handleIssue() {
		if (!canIssue || submitting || lockRef.current) return

		const parsedUnitPrices: number[] = []
		for (let i = 0; i < detail.items.length; i++) {
			const unit = parseMoneyInput(unitPrices[i] ?? "")
			if (unit === null) {
				toast.error(`Enter a valid unit price for ${detail.items[i]!.name}`)
				return
			}
			parsedUnitPrices.push(unit)
		}

		const parsedProcessing = parseMoneyInput(processingFee)
		if (parsedProcessing === null) {
			toast.error("Enter a valid processing fee")
			return
		}

		const parsedIroning = detail.ironing ? parseMoneyInput(ironingFee) : 0
		if (parsedIroning === null) {
			toast.error("Enter a valid ironing fee")
			return
		}

		const parsedPickup = showPickupFee ? parseMoneyInput(pickupFee) : 0
		const parsedDelivery = showDeliveryFee ? parseMoneyInput(deliveryFee) : 0
		if (parsedPickup === null || parsedDelivery === null) {
			toast.error("Enter valid logistics fees")
			return
		}

		if (detail.items.length > 0) {
			const estimatedTotal =
				parsedUnitPrices.reduce(
					(sum, unit, index) => sum + detail.items[index]!.quantity * unit,
					0,
				) +
				parsedProcessing +
				parsedIroning +
				parsedPickup +
				parsedDelivery
			if (estimatedTotal === 0) {
				toast.error(ZERO_TOTAL_WITH_LINE_ITEMS_ERROR)
				return
			}
		}

		lockRef.current = true
		setSubmitting(true)
		try {
			const result = await issueInvoice({
				orderId: detail.id,
				unitPrices: parsedUnitPrices,
				processingFee: parsedProcessing,
				ironingFee: parsedIroning,
				pickupFee: parsedPickup,
				deliveryFee: parsedDelivery,
			})
			toast.success(`Invoice ${result.invoiceNumber} issued`)
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not issue invoice")
		} finally {
			lockRef.current = false
			setSubmitting(false)
		}
	}

	if (detail.invoice) {
		const inv = detail.invoice
		return (
			<Panel
				title="Billing"
				meta={`${inv.invoiceNumber} · ${inv.status}`}
				href={`/admin/invoices/${inv.id}`}
				headerLink="title"
			>
				<div className="px-4 pb-4">
					<ul className="flex flex-col gap-2 border-b border-border pb-3">
						{inv.lineItems.map((item, index) => (
							<li
								key={`${item.name}-${index}`}
								className="flex items-start justify-between gap-3 text-xs"
							>
								<div className="min-w-0">
									<p className="font-semibold">{item.name}</p>
									<p className="text-[11px] text-muted-foreground">
										{item.quantity} × {formatOrderMoney(item.unitPrice)}
									</p>
								</div>
								<p className="shrink-0 font-semibold tabular-nums">
									{formatOrderMoney(item.lineTotal)}
								</p>
							</li>
						))}
					</ul>
					<dl className="mt-3 space-y-1.5 text-xs">
						<div className="flex justify-between gap-2">
							<dt className="text-muted-foreground">Items subtotal</dt>
							<dd className="font-semibold tabular-nums">{formatOrderMoney(inv.itemsSubtotal)}</dd>
						</div>
						<div className="flex justify-between gap-2">
							<dt className="text-muted-foreground">Processing</dt>
							<dd className="font-semibold tabular-nums">{formatOrderMoney(inv.processingFee)}</dd>
						</div>
						{inv.ironingFee > 0 ? (
							<div className="flex justify-between gap-2">
								<dt className="text-muted-foreground">Ironing</dt>
								<dd className="font-semibold tabular-nums">{formatOrderMoney(inv.ironingFee)}</dd>
							</div>
						) : null}
						{inv.pickupFee > 0 ? (
							<div className="flex justify-between gap-2">
								<dt className="text-muted-foreground">Pickup</dt>
								<dd className="font-semibold tabular-nums">{formatOrderMoney(inv.pickupFee)}</dd>
							</div>
						) : null}
						{inv.deliveryFee > 0 ? (
							<div className="flex justify-between gap-2">
								<dt className="text-muted-foreground">Delivery</dt>
								<dd className="font-semibold tabular-nums">{formatOrderMoney(inv.deliveryFee)}</dd>
							</div>
						) : null}
						<Separator className="my-2" />
						<div className="flex justify-between gap-2 text-sm">
							<dt className="font-semibold">Total</dt>
							<dd className="font-semibold tabular-nums">{formatOrderMoney(inv.totalAmount)}</dd>
						</div>
						{inv.amountDue > 0 ? (
							<div className="flex justify-between gap-2">
								<dt className="text-muted-foreground">Amount due</dt>
								<dd className="font-semibold tabular-nums text-foreground">
									{formatOrderMoney(inv.amountDue)}
								</dd>
							</div>
						) : (
							<p className="text-[11px] text-muted-foreground">Paid in full</p>
						)}
					</dl>
					<Link
						href={`/admin/invoices/${inv.id}`}
						className="mt-3 inline-block text-xs font-medium text-primary underline-offset-4 hover:underline"
					>
						Open printable invoice
					</Link>
				</div>
			</Panel>
		)
	}

	return (
		<Panel
			title="Billing"
			meta={canIssue ? "Issue before ready" : "Not available"}
		>
			<div className="flex flex-col gap-4 px-4 pb-4">
				{detail.status === "processing" ? (
					<p className="text-xs leading-relaxed text-muted-foreground">
						Enter charges and issue an invoice before marking this order ready for pickup or
						delivery. Payment can remain pending.
					</p>
				) : canIssue ? (
					<p className="text-xs leading-relaxed text-muted-foreground">
						Set unit prices and fees, then issue the invoice.
					</p>
				) : (
					<p className="text-xs leading-relaxed text-muted-foreground">
						Invoices can only be issued while the order is still in intake or production.
					</p>
				)}

				<fieldset className="min-w-0 space-y-4" disabled={!canIssue || submitting}>
					<div className="space-y-2">
						<p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
							Line items
						</p>
						<ul className="flex flex-col gap-2">
							{detail.items.map((item, index) => (
								<li
									key={`${item.name}-${index}`}
									className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_6rem]"
								>
									<div className="min-w-0">
										<p className="text-xs font-semibold">{item.name}</p>
										<p className="text-[11px] text-muted-foreground">Qty {item.quantity}</p>
									</div>
									<Input
										type="text"
										inputMode="decimal"
										placeholder="Unit price"
										aria-label={`Unit price for ${item.name}`}
										value={unitPrices[index] ?? ""}
										onChange={(event) => {
											const value = event.target.value
											setUnitPrices((current) => {
												const next = [...current]
												next[index] = value
												return next
											})
										}}
										className="h-9 tabular-nums"
									/>
								</li>
							))}
						</ul>
					</div>

					<div className="grid gap-3 sm:grid-cols-2">
						<div className="space-y-1.5">
							<FieldLabel className="text-xs">Processing fee</FieldLabel>
							<Input
								type="text"
								inputMode="decimal"
								value={processingFee}
								onChange={(event) => setProcessingFee(event.target.value)}
								className="h-9 tabular-nums"
							/>
							<FieldDescription>Wash / service charge for the order.</FieldDescription>
						</div>
						{detail.ironing ? (
							<div className="space-y-1.5">
								<FieldLabel className="text-xs">Ironing fee</FieldLabel>
								<Input
									type="text"
									inputMode="decimal"
									value={ironingFee}
									onChange={(event) => setIroningFee(event.target.value)}
									className="h-9 tabular-nums"
								/>
							</div>
						) : null}
					</div>

					{detail.requiresLogistics && deliveryKind ? (
						<div className="space-y-2">
							<p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
								Logistics · {DELIVERY_KIND_LABEL[deliveryKind]}
							</p>
							<div className="grid gap-3 sm:grid-cols-2">
								{showPickupFee ? (
									<div className="space-y-1.5">
										<FieldLabel className="text-xs">Pickup fee</FieldLabel>
										<Input
											type="text"
											inputMode="decimal"
											value={pickupFee}
											onChange={(event) => setPickupFee(event.target.value)}
											className="h-9 tabular-nums"
										/>
									</div>
								) : null}
								{showDeliveryFee ? (
									<div className="space-y-1.5">
										<FieldLabel className="text-xs">Delivery fee</FieldLabel>
										<Input
											type="text"
											inputMode="decimal"
											value={deliveryFee}
											onChange={(event) => setDeliveryFee(event.target.value)}
											className="h-9 tabular-nums"
										/>
									</div>
								) : null}
							</div>
						</div>
					) : (
						<p className="text-[11px] text-muted-foreground">
							Shop counter pickup — logistics fees stay at zero.
						</p>
					)}

					<div className="flex flex-col gap-2 border-t border-border pt-3">
						{zeroTotalWithLineItems ? (
							<p className="text-xs text-destructive" role="alert">
								{ZERO_TOTAL_WITH_LINE_ITEMS_ERROR}
							</p>
						) : null}
						<div className="flex flex-wrap items-center justify-between gap-3">
						<p className="text-xs text-muted-foreground">
							Estimated total{" "}
							<span
								className={cn(
									"font-semibold tabular-nums text-foreground",
									draftTotal === null && "text-muted-foreground",
									zeroTotalWithLineItems && "text-destructive",
								)}
							>
								{draftTotal !== null ? formatOrderMoney(draftTotal) : "—"}
							</span>
						</p>
						<Button
							type="button"
							size="sm"
							disabled={
								!canIssue || submitting || draftTotal === null || zeroTotalWithLineItems
							}
							onClick={() => void handleIssue()}
						>
							{submitting ? <Spinner className="size-4" /> : "Issue invoice"}
						</Button>
						</div>
					</div>
				</fieldset>
			</div>
		</Panel>
	)
}