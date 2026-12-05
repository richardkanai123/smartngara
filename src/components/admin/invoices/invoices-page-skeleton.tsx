import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Skeleton } from "@/components/ui/skeleton"

export function InvoicesPageSkeleton() {
	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />
			<div className="space-y-1">
				<Skeleton className="h-8 w-36" />
				<Skeleton className="h-4 w-56" />
			</div>
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{Array.from({ length: 4 }).map((_, index) => (
					<Skeleton key={index} className="h-[6.5rem] w-full" />
				))}
			</div>
			<Skeleton className="h-96 w-full" />
		</div>
	)
}