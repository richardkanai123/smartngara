import { Suspense } from "react"

import { AdminInvoiceDetailPage } from "@/components/admin/invoices/admin-invoice-detail-page"
import { InvoiceDetailSkeleton } from "@/components/admin/invoices/invoice-detail-skeleton"

type PageProps = {
	params: Promise<{ invoiceId: string }>
}

async function AdminInvoiceDetailRoute({ params }: PageProps) {
	const { invoiceId } = await params
	return <AdminInvoiceDetailPage invoiceId={invoiceId} />
}

export default function AdminInvoiceDetailPageRoute(props: PageProps) {
	return (
		<Suspense fallback={<InvoiceDetailSkeleton />}>
			<AdminInvoiceDetailRoute {...props} />
		</Suspense>
	)
}