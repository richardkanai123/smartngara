"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useConvexAuth, useQuery } from "convex/react"

import { InvoiceDetailActions } from "./detail-actions/invoice-detail-actions"
import { InvoicePrintableDocument } from "./invoice-printable-document"
import { InvoiceDetailNotFound, InvoiceDetailSkeleton } from "./invoice-detail-skeleton"

export function AdminInvoiceDetailPage({ invoiceId }: { invoiceId: string }) {
	const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
	const detail = useQuery(
		api.lib.invoices.getInvoiceDetailForAdmin,
		isAuthenticated ? { invoiceId: invoiceId as Id<"invoices"> } : "skip",
	)

	if (isAuthLoading || !isAuthenticated || detail === undefined) {
		return <InvoiceDetailSkeleton />
	}

	if (detail === null) {
		return <InvoiceDetailNotFound />
	}

	return (
		<div className="invoice-print-root mx-auto flex w-full max-w-[52rem] flex-col gap-4 p-4 md:p-6 print:max-w-none print:gap-0 print:p-0">
			<InvoiceDetailActions detail={detail} />
			<InvoicePrintableDocument detail={detail} />
		</div>
	)
}