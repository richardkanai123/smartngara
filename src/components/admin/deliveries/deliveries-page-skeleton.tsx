import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Skeleton } from "@/components/ui/skeleton"

export function DeliveriesPageSkeleton() {
	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />
			<Skeleton className="h-8 w-40" />
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{Array.from({ length: 4 }).map((_, i) => (
					<Skeleton key={i} className="h-28 w-full" />
				))}
			</div>
			<Skeleton className="h-96 w-full" />
		</div>
	)
}