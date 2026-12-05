import { cn } from "@/lib/utils"

export const ORDERS_TABLE_PAGE_SIZE = 15
export const ORDERS_TABLE_PAGINATION_THRESHOLD = 15

type TablePageIndicatorProps = {
	pageIndex: number
	pageCount: number
	pageSize: number
	totalRows: number
	className?: string
}

export function TablePageIndicator({
	pageIndex,
	pageCount,
	pageSize,
	totalRows,
	className,
}: TablePageIndicatorProps) {
	if (pageCount <= 1) return null

	const start = pageIndex * pageSize + 1
	const end = Math.min(totalRows, (pageIndex + 1) * pageSize)

	return (
		<p
			role="status"
			className={cn(
				"border-t border-border px-4 py-3 text-[11px] leading-relaxed text-muted-foreground tabular-nums",
				className,
			)}
		>
			Page {pageIndex + 1} of {pageCount}
			<span className="text-border"> · </span>
			{pageSize} per page
			<span className="text-border"> · </span>
			Showing {start}–{end} of {totalRows}
		</p>
	)
}