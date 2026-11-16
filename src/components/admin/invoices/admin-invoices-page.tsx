"use client"

import { api } from "@convex/_generated/api"
import { useQuery } from "convex/react"
import { format } from "date-fns"
import { Invoice as InvoiceIcon } from "@phosphor-icons/react"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

const INVOICE_STATUS_LABEL: Record<string, string> = {
	draft: "Draft",
	pending: "Pending",
	partial: "Partial",
	paid: "Paid",
	cancelled: "Cancelled",
}

const INVOICE_STATUS_CLASS: Record<string, string> = {
	draft: "text-muted-foreground",
	pending: "text-status-idle",
	partial: "text-primary",
	paid: "text-status-working",
	cancelled: "text-status-down",
}

function formatMoney(amount: number) {
	return amount.toLocaleString(undefined, {
		minimumFractionDigits: 0,
		maximumFractionDigits: 2,
	})
}

function InvoicesPageSkeleton() {
	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />
			<Skeleton className="h-8 w-32" />
			<Skeleton className="h-64 w-full" />
		</div>
	)
}

export function AdminInvoicesPage() {
	const data = useQuery(api.lib.invoices.listInvoicesForAdmin)

	if (data === undefined) {
		return <InvoicesPageSkeleton />
	}

	const openCount = data.counts.pending + data.counts.partial

	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />

			<header>
				<h1 className="font-heading text-xl tracking-tight text-foreground">Invoices</h1>
				<p className="mt-1 text-xs text-muted-foreground">
					{openCount} awaiting payment · {formatMoney(data.outstanding)} due (shown)
				</p>
			</header>

			<Panel title="Recent invoices" meta={data.shown > 0 ? `${data.shown} shown` : undefined}>
				{data.invoices.length === 0 ? (
					<PanelEmpty>
						<InvoiceIcon className="size-8 text-muted-foreground/50" aria-hidden />
						<p>No invoices yet.</p>
					</PanelEmpty>
				) : (
					<ul className="flex flex-col px-4 pb-2">
						{data.invoices.map((invoice) => (
							<li
								key={invoice.id}
								className="grid gap-2 border-t border-border py-3 first:border-t-0 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]"
							>
								<div className="min-w-0">
									<p className="truncate text-xs font-semibold tabular-nums">{invoice.invoiceNumber}</p>
									<p className="truncate text-[11px] text-muted-foreground">{invoice.clientName}</p>
								</div>
								<p className="text-[11px] text-muted-foreground tabular-nums sm:text-center">
									{format(invoice.createdAt, "d MMM yyyy")}
								</p>
								<div className="text-right">
									<p className="text-xs font-semibold tabular-nums">{formatMoney(invoice.totalAmount)}</p>
									<p
										className={cn(
											"text-[11px] font-medium",
											INVOICE_STATUS_CLASS[invoice.status] ?? "text-foreground",
										)}
									>
										{INVOICE_STATUS_LABEL[invoice.status] ?? invoice.status}
										{invoice.amountDue > 0 && invoice.status !== "paid"
											? ` · ${formatMoney(invoice.amountDue)} due`
											: ""}
									</p>
								</div>
							</li>
						))}
					</ul>
				)}
			</Panel>
		</div>
	)
}