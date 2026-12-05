"use client"

import { ArrowSquareOut, Printer } from "@phosphor-icons/react"
import Link from "next/link"

import { panelClass } from "@/components/admin/dashboard/panel"
import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import {
	INVOICE_STATUS_CLASS,
	INVOICE_STATUS_LABEL,
	INVOICE_STATUS_SURFACE,
} from "../invoice-status"
import type { InvoiceDetailForAdmin } from "../types"

import type { InvoiceActionPermissions } from "./invoice-action-permissions"
import { InvoiceToolbarActions } from "./invoice-toolbar-actions"
import { InvoiceToolbarPayments } from "./invoice-toolbar-payments"

type InvoiceDetailToolbarProps = {
	detail: InvoiceDetailForAdmin
	permissions: InvoiceActionPermissions
	disabled: boolean
	isConfirmingPayment: (paymentId: string) => boolean
	onEdit: () => void
	onRecordPayment: () => void
	onCancel: () => void
	onConfirmPayment: (paymentId: InvoiceDetailForAdmin["payments"][0]["id"]) => void
}

function ToolbarDivider() {
	return (
		<span
			className="hidden h-4 w-px shrink-0 bg-border sm:block"
			role="presentation"
			aria-hidden
		/>
	)
}

export function InvoiceDetailToolbar({
	detail,
	permissions,
	disabled,
	isConfirmingPayment,
	onEdit,
	onRecordPayment,
	onCancel,
	onConfirmPayment,
}: InvoiceDetailToolbarProps) {
	const showInvoiceActions =
		permissions.canEdit || permissions.canPay || permissions.canCancel

	return (
		<div
			className={cn(
				panelClass,
				"print:hidden motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-300",
			)}
		>
			<div className="flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
				<div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
					<AdminBackLink href="/admin/invoices" label="Invoices" />
					<div className="flex min-w-0 flex-wrap items-center gap-2">
						<h1 className="font-heading text-lg leading-none tracking-tight text-foreground tabular-nums sm:text-xl">
							{detail.invoiceNumber}
						</h1>
						<span
							className={cn(
								"inline-flex h-6 max-w-full items-center border px-2.5 text-[10px] font-semibold tracking-[0.04em] uppercase",
								INVOICE_STATUS_SURFACE[detail.status],
								INVOICE_STATUS_CLASS[detail.status],
							)}
						>
							{INVOICE_STATUS_LABEL[detail.status] ?? detail.status}
						</span>
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-2 lg:justify-end">
					<Link
						href={`/admin/orders/${detail.order.id}`}
						className={buttonVariants({ variant: "outline", size: "sm" })}
					>
						<ArrowSquareOut className="size-4" aria-hidden />
						{detail.order.orderNumber}
					</Link>

					{showInvoiceActions ? (
						<>
							<ToolbarDivider />
							<InvoiceToolbarActions
								permissions={permissions}
								disabled={disabled}
								onEdit={onEdit}
								onRecordPayment={onRecordPayment}
								onCancel={onCancel}
							/>
						</>
					) : null}

					<ToolbarDivider />
					<Button type="button" size="sm" onClick={() => window.print()}>
						<Printer className="size-4" aria-hidden />
						Print invoice
					</Button>
				</div>
			</div>

			{detail.amountPaid > 0 && !permissions.canCancel ? (
				<p className="border-t border-border px-4 py-2 text-[11px] leading-relaxed text-muted-foreground">
					Invoices with payments cannot be cancelled.
				</p>
			) : null}

			<InvoiceToolbarPayments
				detail={detail}
				disabled={disabled}
				isConfirmingPayment={isConfirmingPayment}
				onConfirmPayment={onConfirmPayment}
			/>
		</div>
	)
}