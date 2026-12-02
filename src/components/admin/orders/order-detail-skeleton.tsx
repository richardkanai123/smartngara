import Link from "next/link"

import { PanelEmpty } from "@/components/admin/dashboard/panel"
import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Skeleton } from "@/components/ui/skeleton"

export function OrderDetailSkeleton() {
	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<Skeleton className="h-4 w-24" />
			<Skeleton className="h-[9.5rem] w-full sm:h-36" />
			<div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
				<div className="flex flex-col gap-4">
					<Skeleton className="h-72 w-full" />
					<Skeleton className="h-48 w-full" />
				</div>
				<Skeleton className="h-96 w-full" />
			</div>
		</div>
	)
}

export function OrderDetailNotFound() {
	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin/orders" label="Orders" />
			<PanelEmpty>
				<p>Order not found.</p>
				<Link
					href="/admin/orders"
					className="text-xs text-primary underline-offset-4 transition-colors duration-150 ease-out hover:underline"
				>
					Back to orders
				</Link>
			</PanelEmpty>
		</div>
	)
}