"use client"

import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

import { formatInvoiceMoney } from "../invoice-detail-format"
import type { InvoiceDetailForAdmin } from "../types"

type InvoiceToolbarPaymentsProps = {
	detail: InvoiceDetailForAdmin
	disabled: boolean
	isConfirmingPayment: (paymentId: string) => boolean
	onConfirmPayment: (paymentId: InvoiceDetailForAdmin["payments"][0]["id"]) => void
}

export function InvoiceToolbarPayments({
	detail,
	disabled,
	isConfirmingPayment,
	onConfirmPayment,
}: InvoiceToolbarPaymentsProps) {
	if (detail.payments.length === 0) {
		return null
	}

	return (
		<div className="border-t border-border px-4 py-3">
			<div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
				<div className="min-w-0">
					<p className="text-[11px] font-medium text-muted-foreground">Payments</p>
					<p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
						{formatInvoiceMoney(detail.amountPaid)} recorded
						{detail.amountDue > 0 ? (
							<span className="font-normal text-muted-foreground">
								{" "}
								· {formatInvoiceMoney(detail.amountDue)} due
							</span>
						) : null}
					</p>
				</div>
				<ul className="flex min-w-0 flex-1 flex-col gap-2 sm:max-w-xl">
					{detail.payments.map((payment) => (
						<li
							key={payment.id}
							className="flex flex-col gap-2 border border-border bg-muted/30 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
						>
							<div className="min-w-0 flex-1">
								<div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
									<p className="text-sm font-semibold tabular-nums">
										{formatInvoiceMoney(payment.amount)}
									</p>
									<span
										className={cn(
											"text-[10px] font-semibold uppercase tracking-wide",
											payment.status === "confirmed"
												? "text-status-working"
												: payment.status === "pending"
													? "text-status-idle"
													: "text-status-down",
										)}
									>
										{payment.status}
									</span>
								</div>
								<p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground capitalize">
									{payment.paymentMethod}
									{payment.referenceId ? ` · ${payment.referenceId}` : ""}
									{" · "}
									{payment.recordedByName} ·{" "}
									{format(payment.recordedAt, "d MMM yyyy, HH:mm")}
								</p>
								{payment.notes ? (
									<p className="mt-1 text-[11px] text-muted-foreground">{payment.notes}</p>
								) : null}
							</div>
							{payment.status === "pending" ? (
								<Button
									type="button"
									size="sm"
									className="shrink-0 sm:self-center"
									disabled={disabled}
									onClick={() => void onConfirmPayment(payment.id)}
								>
									{isConfirmingPayment(payment.id) ? (
										<Spinner className="size-3.5" />
									) : (
										"Confirm"
									)}
								</Button>
							) : null}
						</li>
					))}
				</ul>
			</div>
		</div>
	)
}