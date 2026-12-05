"use client"

import { api } from "@convex/_generated/api"
import { useQuery } from "convex/react"
import { format } from "date-fns"
import { Invoice as InvoiceIcon } from "@phosphor-icons/react"
import Link from "next/link"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { cn } from "@/lib/utils"

import { formatInvoiceMoney } from "./invoice-detail-format"
import {
	INVOICE_STATUS_CLASS,
	INVOICE_STATUS_LABEL,
	INVOICE_STATUS_SURFACE,
} from "./invoice-status"
import { InvoicesPageSkeleton } from "./invoices-page-skeleton"
import { InvoicesPageSummary } from "./invoices-page-summary"

type InvoiceRow = {
	id: string
	invoiceNumber: string
	status: string
	totalAmount: number
	amountDue: number
	clientName: string
	createdAt: number
}

function InvoiceStatusBadge({ status }: { status: string }) {
	return (
		<span
			className={cn(
				"inline-flex border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase",
				INVOICE_STATUS_SURFACE[status],
				INVOICE_STATUS_CLASS[status] ?? "text-foreground",
			)}
		>
			{INVOICE_STATUS_LABEL[status] ?? status}
		</span>
	)
}

function InvoiceListRow({ invoice }: { invoice: InvoiceRow }) {
	const showDue = invoice.amountDue > 0 && invoice.status !== "paid"

	return (
		<li className="border-t border-border first:border-t-0">
			<Link
				href={`/admin/invoices/${invoice.id}`}
				className={cn(
					"group grid gap-3 px-4 py-3 transition-colors duration-150 ease-out",
					"hover:bg-muted/45 focus-visible:bg-muted/45 focus-visible:outline-none",
					"sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_6.5rem_minmax(0,6.5rem)_auto] sm:items-center",
				)}
			>
				<div className="min-w-0">
					<p className="font-mono text-xs font-semibold tracking-tight tabular-nums transition-colors group-hover:text-primary">
						{invoice.invoiceNumber}
					</p>
					<p className="mt-0.5 text-[11px] text-muted-foreground sm:hidden">
						{format(invoice.createdAt, "d MMM yyyy")}
					</p>
				</div>

				<p className="min-w-0 truncate text-sm font-medium">{invoice.clientName}</p>

				<time
					dateTime={new Date(invoice.createdAt).toISOString()}
					className="hidden text-[11px] text-muted-foreground tabular-nums sm:block"
				>
					{format(invoice.createdAt, "d MMM yyyy")}
				</time>

				<div className="text-left sm:text-right">
					<p className="text-sm font-semibold tabular-nums">{formatInvoiceMoney(invoice.totalAmount)}</p>
					{showDue ? (
						<p className="mt-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
							{formatInvoiceMoney(invoice.amountDue)} due
						</p>
					) : null}
				</div>

				<div className="flex items-center justify-between gap-2 sm:justify-end">
					<InvoiceStatusBadge status={invoice.status} />
					<span className="text-[11px] font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:opacity-100 sm:sr-only">
						Open
					</span>
				</div>
			</Link>
		</li>
	)
}

export function AdminInvoicesPage() {
	const data = useQuery(api.lib.invoices.listInvoicesForAdmin)

	if (data === undefined) {
		return <InvoicesPageSkeleton />
	}

	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />

			<header>
				<h1 className="font-heading text-xl tracking-tight text-foreground">Invoices</h1>
				<p className="mt-1 text-xs text-muted-foreground">
					Billing ledger and printable invoices for customer handoff
				</p>
			</header>

			<InvoicesPageSummary
				counts={data.counts}
				outstanding={data.outstanding}
				shown={data.shown}
			/>

			<Panel title="Ledger" meta={data.shown > 0 ? `${data.shown} recent` : undefined}>
				{data.invoices.length === 0 ? (
					<PanelEmpty>
						<InvoiceIcon className="size-8 text-muted-foreground/50" aria-hidden />
						<p>No invoices yet.</p>
						<p className="max-w-xs text-[11px] leading-relaxed">
							Issue an invoice from an order&apos;s billing section before marking it ready.
						</p>
					</PanelEmpty>
				) : (
					<>
						<div
							className="hidden border-b border-border px-4 pb-2 text-[10px] font-semibold tracking-wide text-muted-foreground uppercase sm:grid sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)_6.5rem_minmax(0,6.5rem)_auto] sm:gap-3"
							aria-hidden
						>
							<span>Invoice</span>
							<span>Customer</span>
							<span>Issued</span>
							<span className="text-right">Total</span>
							<span className="text-right">Status</span>
						</div>
						<ul className="flex flex-col pb-2">
							{data.invoices.map((invoice) => (
								<InvoiceListRow key={invoice.id} invoice={invoice} />
							))}
						</ul>
					</>
				)}
			</Panel>
		</div>
	)
}