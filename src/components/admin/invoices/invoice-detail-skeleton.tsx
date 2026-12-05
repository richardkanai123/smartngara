import Link from "next/link"

import { PanelEmpty } from "@/components/admin/dashboard/panel"
import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Skeleton } from "@/components/ui/skeleton"

export function InvoiceDetailSkeleton() {
	return (
		<div className="mx-auto flex w-full max-w-[52rem] flex-col gap-4 p-4 md:p-6">
			<Skeleton className="h-[7.5rem] w-full" />
			<Skeleton className="h-[40rem] w-full" />
		</div>
	)
}

export function InvoiceDetailNotFound() {
	return (
		<div className="mx-auto flex w-full max-w-[52rem] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin/invoices" label="Invoices" />
			<PanelEmpty>
				<p>Invoice not found.</p>
				<Link
					href="/admin/invoices"
					className="text-xs text-primary underline-offset-4 transition-colors duration-150 ease-out hover:underline"
				>
					Back to invoices
				</Link>
			</PanelEmpty>
		</div>
	)
}