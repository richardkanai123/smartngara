"use client"

import type { Doc } from "@convex/_generated/dataModel"
import { ArrowDown, ArrowUp, CaretUpDown, MagnifyingGlass } from "@phosphor-icons/react"
import {
	type Column,
	type ColumnDef,
	type FilterFn,
	type SortingState,
	flexRender,
	functionalUpdate,
	getCoreRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	useReactTable,
} from "@tanstack/react-table"
import { format } from "date-fns"
import { useRouter } from "next/navigation"
import {
	type MouseEventHandler,
	useCallback,
	useEffect,
	useId,
	useState,
	useTransition,
} from "react"

import {
	ORDER_PIPELINE_RANK,
	ORDER_STATUS_CLASS,
	ORDER_STATUS_LABEL,
	type OrderStatus,
} from "@/components/admin/status"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import {
	ORDERS_TABLE_PAGE_SIZE,
	ORDERS_TABLE_PAGINATION_THRESHOLD,
	TablePageIndicator,
} from "@/components/admin/table/table-page-indicator"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

export type OrdersTableRow = {
	id: Doc<"orders">["_id"]
	orderNumber: string
	status: Doc<"orders">["status"]
	clientName: string
	clientIsWalkIn: boolean
	staffName: string
	itemCount: number
	createdAt: number
}

const DEFAULT_SORTING: SortingState = [{ id: "createdAt", desc: true }]
const ORDERS_SEARCH_DEBOUNCE_MS = 300

const ordersTableGlobalFilterFn: FilterFn<OrdersTableRow> = (row, _columnId, filterValue) => {
	const query = String(filterValue ?? "")
		.trim()
		.toLowerCase()
	if (!query) return true
	return (
		row.original.orderNumber.toLowerCase().includes(query) ||
		row.original.clientName.toLowerCase().includes(query)
	)
}

function statusSortValue(status: OrderStatus) {
	const rank = ORDER_PIPELINE_RANK[status]
	return `${rank.toString().padStart(2, "0")}-${ORDER_STATUS_LABEL[status]}`
}

function OrdersTableColumnHeader<TData, TValue>({
	column,
	title,
	align = "left",
	onClick,
}: {
	column: Column<TData, TValue>
	title: string
	align?: "left" | "right"
	onClick: MouseEventHandler<HTMLButtonElement> | undefined
}) {
	const sorted = column.getIsSorted()

	if (!column.getCanSort()) {
		return (
			<span
				className={cn(
					"px-2 font-medium text-foreground",
					align === "right" && "ml-auto block text-right",
				)}
			>
				{title}
			</span>
		)
	}

	return (
		<button
			type="button"
			className={cn(
				buttonVariants({ variant: "ghost", size: "sm" }),
				"-ml-2 h-8 gap-0.5 px-2 font-medium text-foreground",
				align === "right" && "ml-auto",
			)}
			onClick={onClick}
		>
			{title}
			{sorted === "desc" ? (
				<ArrowDown data-icon="inline-end" aria-hidden />
			) : sorted === "asc" ? (
				<ArrowUp data-icon="inline-end" aria-hidden />
			) : (
				<CaretUpDown
					data-icon="inline-end"
					aria-hidden
					className="text-muted-foreground"
				/>
			)}
		</button>
	)
}

const ordersTableColumns: ColumnDef<OrdersTableRow>[] = [
	{
		id: "orderNumber",
		accessorKey: "orderNumber",
		enableSorting: true,
		header: ({ column }) => (
			<OrdersTableColumnHeader
				column={column}
				title="Order"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => (
			<span className="font-medium tabular-nums">{row.original.orderNumber}</span>
		),
	},
	{
		id: "clientName",
		accessorKey: "clientName",
		enableSorting: true,
		header: ({ column }) => (
			<OrdersTableColumnHeader
				column={column}
				title="Client"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => (
			<div className="min-w-0 max-w-[14rem]">
				<span className="block truncate">{row.original.clientName}</span>
				{row.original.clientIsWalkIn ? (
					<span className="text-[11px] text-muted-foreground">Walk-in</span>
				) : null}
			</div>
		),
	},
	{
		id: "itemCount",
		accessorKey: "itemCount",
		enableSorting: true,
		header: ({ column }) => (
			<OrdersTableColumnHeader
				column={column}
				title="Items"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => <span className="tabular-nums">{row.original.itemCount}</span>,
		meta: { className: "hidden md:table-cell" },
	},
	{
		id: "staffName",
		accessorKey: "staffName",
		enableSorting: true,
		header: ({ column }) => (
			<OrdersTableColumnHeader
				column={column}
				title="Handled by"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => (
			<span className="block max-w-[10rem] truncate">{row.original.staffName}</span>
		),
		meta: { className: "hidden lg:table-cell" },
	},
	{
		id: "status",
		accessorKey: "status",
		enableSorting: true,
		sortingFn: (rowA, rowB) =>
			statusSortValue(rowA.original.status).localeCompare(
				statusSortValue(rowB.original.status),
			),
		header: ({ column }) => (
			<OrdersTableColumnHeader
				column={column}
				title="Status"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => (
			<Badge
				variant="secondary"
				className={cn("font-medium", ORDER_STATUS_CLASS[row.original.status])}
			>
				{ORDER_STATUS_LABEL[row.original.status]}
			</Badge>
		),
	},
	{
		id: "createdAt",
		accessorKey: "createdAt",
		enableSorting: true,
		sortDescFirst: true,
		header: ({ column }) => (
			<OrdersTableColumnHeader
				column={column}
				title="Created"
				align="right"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => (
			<span className="tabular-nums text-muted-foreground">
				{format(row.original.createdAt, "d MMM yyyy, HH:mm")}
			</span>
		),
		meta: { className: "text-right" },
	},
]

type OrdersTableProps = {
	orders: OrdersTableRow[]
	shown: number
	totalOrders: number
	/** Optional: parent-driven async search (e.g. future server filter). */
	isSearchLoading?: boolean
}

export function OrdersTable({
	orders,
	shown,
	totalOrders,
	isSearchLoading = false,
}: OrdersTableProps) {
	const router = useRouter()
	const searchId = useId()
	const [isFilterTransitionPending, startFilterTransition] = useTransition()
	const [sorting, setSorting] = useState<SortingState>(DEFAULT_SORTING)
	const [searchInput, setSearchInput] = useState("")
	const [globalFilter, setGlobalFilter] = useState("")
	const [pagination, setPagination] = useState({
		pageIndex: 0,
		pageSize: ORDERS_TABLE_PAGE_SIZE,
	})

	useEffect(() => {
		const timer = window.setTimeout(() => {
			startFilterTransition(() => {
				setGlobalFilter(searchInput)
			})
		}, ORDERS_SEARCH_DEBOUNCE_MS)
		return () => window.clearTimeout(timer)
	}, [searchInput])

	useEffect(() => {
		setPagination((current) => ({ ...current, pageIndex: 0 }))
	}, [globalFilter, sorting])
	const onSortingChange = useCallback(
		(updater: Parameters<typeof setSorting>[0]) => {
			setSorting((prev) => functionalUpdate(updater, prev))
		},
		[],
	)
	const onGlobalFilterChange = useCallback(
		(updater: Parameters<typeof setGlobalFilter>[0]) => {
			setGlobalFilter((prev) => functionalUpdate(updater, prev))
		},
		[],
	)
	const onPaginationChange = useCallback(
		(updater: Parameters<typeof setPagination>[0]) => {
			setPagination((prev) => functionalUpdate(updater, prev))
		},
		[],
	)

	const table = useReactTable({
		data: orders,
		columns: ordersTableColumns,
		state: { sorting, globalFilter, pagination },
		onSortingChange,
		onGlobalFilterChange,
		onPaginationChange,
		globalFilterFn: ordersTableGlobalFilterFn,
		getCoreRowModel: getCoreRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		getSortedRowModel: getSortedRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		autoResetPageIndex: true,
		enableSortingRemoval: true,
	})

	const filteredRowCount = table.getFilteredRowModel().rows.length
	const shouldPaginate = filteredRowCount > ORDERS_TABLE_PAGINATION_THRESHOLD
	const tableRows = shouldPaginate
		? table.getPaginationRowModel().rows
		: table.getRowModel().rows
	const pageCount = shouldPaginate ? table.getPageCount() : 1
	const isFiltering = globalFilter.trim().length > 0
	const isDebouncingSearch = searchInput !== globalFilter
	const isSearchBusy =
		isDebouncingSearch || isFilterTransitionPending || isSearchLoading

	const openOrder = (id: OrdersTableRow["id"]) => {
		router.push(`/admin/orders/${id}`)
	}

	return (
		<Panel
			title="All orders"
			meta={
				isFiltering
					? `${filteredRowCount} matching · ${orders.length} loaded`
					: shown < totalOrders
						? `Newest ${shown} of ${totalOrders}`
						: `${totalOrders} total`
			}
		>
			{orders.length === 0 ? (
				<PanelEmpty>
					<p>No orders yet. Use New order to record a counter drop-off.</p>
				</PanelEmpty>
			) : (
				<>
					<div className="px-4 pb-3">
						<InputGroup
							className={cn(
								"max-w-sm transition-[opacity,box-shadow] duration-200 ease-out",
								isDebouncingSearch &&
								"opacity-95 shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--ring)_25%,transparent)]",
							)}
						>
							<InputGroupAddon align="inline-start">
								<MagnifyingGlass
									aria-hidden
									className={cn(
										"transition-opacity duration-200",
										isDebouncingSearch && "opacity-70",
									)}
								/>
							</InputGroupAddon>
							<InputGroupInput
								id={searchId}
								type="search"
								value={searchInput}
								onChange={(event) => setSearchInput(event.target.value)}
								placeholder="Search order or client"
								aria-label="Search orders by order number or client name"
								aria-busy={isSearchBusy}
								autoComplete="off"
							/>
							<InputGroupAddon
								align="inline-end"
								className={cn(
									"pointer-events-none pr-2 transition-opacity duration-200",
									isSearchBusy ? "opacity-100" : "opacity-0",
								)}
								aria-hidden={!isSearchBusy}
							>
								<Spinner className="size-3.5 text-muted-foreground" />
							</InputGroupAddon>
						</InputGroup>
						{isSearchBusy ? (
							<p className="mt-1.5 text-[11px] text-muted-foreground" role="status">
								Searching…
							</p>
						) : null}
					</div>
					{filteredRowCount === 0 ? (
						<PanelEmpty>
							<p>No orders match &ldquo;{globalFilter.trim()}&rdquo;.</p>
						</PanelEmpty>
					) : (
						<Table
							className={cn(
								"transition-opacity duration-200 ease-out motion-reduce:transition-none",
								isSearchBusy && "opacity-80",
							)}
						>
							<TableHeader>
								{table.getHeaderGroups().map((headerGroup) => (
									<TableRow key={headerGroup.id}>
										{headerGroup.headers.map((header) => {
											const sorted = header.column.getIsSorted()
											const meta = header.column.columnDef.meta as
												| { className?: string }
												| undefined
											return (
												<TableHead
													key={header.id}
													className={meta?.className}
													aria-sort={
														sorted === "asc"
															? "ascending"
															: sorted === "desc"
																? "descending"
																: "none"
													}
												>
													{header.isPlaceholder
														? null
														: flexRender(header.column.columnDef.header, header.getContext())}
												</TableHead>
											)
										})}
									</TableRow>
								))}
							</TableHeader>
							<TableBody>
								{tableRows.map((row) => (
									<TableRow
										key={row.id}
										tabIndex={0}
										role="link"
										aria-label={`Open order ${row.original.orderNumber}`}
										onClick={() => openOrder(row.original.id)}
										onKeyDown={(e) => {
											if (e.key === "Enter" || e.key === " ") {
												e.preventDefault()
												openOrder(row.original.id)
											}
										}}
										className={cn(
											"cursor-pointer transition-colors duration-150 ease-out",
											"hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none",
											"active:bg-muted/70 motion-reduce:active:bg-muted/50",
										)}
									>
										{row.getVisibleCells().map((cell) => {
											const meta = cell.column.columnDef.meta as { className?: string } | undefined
											return (
												<TableCell key={cell.id} className={meta?.className}>
													{flexRender(cell.column.columnDef.cell, cell.getContext())}
												</TableCell>
											)
										})}
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
					{shouldPaginate && filteredRowCount > 0 ? (
						<TablePageIndicator
							pageIndex={pagination.pageIndex}
							pageCount={pageCount}
							pageSize={ORDERS_TABLE_PAGE_SIZE}
							totalRows={filteredRowCount}
						/>
					) : null}
				</>
			)}
		</Panel>
	)
}