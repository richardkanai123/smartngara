import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { panelClass } from "@/components/admin/dashboard/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export function MachinesPageSkeleton() {
	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />
			<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div className="space-y-2">
					<Skeleton className="h-7 w-32" />
					<Skeleton className="h-4 w-56" />
				</div>
				<Skeleton className="h-10 w-36 shrink-0" />
			</div>
			<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
				{Array.from({ length: 4 }).map((_, index) => (
					<Skeleton key={index} className={cn(panelClass, "h-28")} />
				))}
			</div>
			<section className={cn(panelClass, "flex flex-col")}>
				<div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
					<Skeleton className="h-4 w-20" />
					<Skeleton className="h-4 w-24" />
				</div>
				<div className="border-b border-border px-4 pt-1 pb-3">
					<div className="flex gap-2">
						{Array.from({ length: 4 }).map((_, i) => (
							<Skeleton key={i} className="h-9 w-24" />
						))}
					</div>
				</div>
				<div className="grid grid-cols-2 border-t border-border sm:grid-cols-4">
					{Array.from({ length: 8 }).map((_, i) => (
						<div
							key={i}
							className="flex flex-col items-center gap-2 border-r border-b border-border px-3 py-6 even:border-r-0 sm:even:border-r sm:nth-[4n]:border-r-0"
						>
							<Skeleton className="aspect-square w-16 sm:w-[4.5rem]" />
							<Skeleton className="h-3 w-20" />
							<Skeleton className="h-3 w-14" />
						</div>
					))}
				</div>
			</section>
		</div>
	)
}