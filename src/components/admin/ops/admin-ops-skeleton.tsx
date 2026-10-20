export function AdminOpsSkeleton() {
	return (
		<div className="mx-auto flex w-full max-w-[1920px] flex-col gap-4 px-3 py-4 md:px-4">
			<div className="h-16 animate-pulse rounded-sm border border-border bg-muted" />
			<div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
				<div className="flex flex-col gap-4 lg:col-span-3">
					<div className="h-[min(520px,70dvh)] animate-pulse rounded-sm bg-muted" />
					<div className="h-64 animate-pulse rounded-sm bg-muted" />
				</div>
				<div className="flex flex-col gap-4 lg:col-span-6">
					<div className="min-h-[480px] animate-pulse rounded-sm bg-muted" />
					<div className="grid grid-cols-2 gap-4">
						<div className="h-52 animate-pulse bg-muted" />
						<div className="h-52 animate-pulse bg-muted" />
					</div>
				</div>
				<div className="flex flex-col gap-4 lg:col-span-3">
					<div className="h-[min(520px,70dvh)] animate-pulse rounded-sm bg-muted" />
					<div className="h-56 animate-pulse rounded-sm bg-muted" />
				</div>
			</div>
		</div>
	)
}
