import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Skeleton } from "@/components/ui/skeleton"

export function OrdersPageSkeleton() {
	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />
			<div className="flex items-center justify-between gap-3">
				<Skeleton className="h-8 w-32" />
				<Skeleton className="h-9 w-28" />
			</div>
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{Array.from({ length: 4 }).map((_, i) => (
					<Skeleton key={i} className="h-28 w-full" />
				))}
			</div>
			<Skeleton className="h-96 w-full" />
		</div>
	)
}