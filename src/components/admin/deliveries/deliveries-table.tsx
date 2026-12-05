"use client"

import { ArrowDown, ArrowUp, CaretUpDown, MagnifyingGlass, Truck } from "@phosphor-icons/react"
import {
	type Column,
	type ColumnDef,
	type FilterFn,
	type SortingState,
	flexRender,
	functionalUpdate,
	getCoreRowModel,
	getFilteredRowModel,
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
	useMemo,
	useState,
	useTransition,
} from "react"

import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import {
	DELIVERY_KIND_LABEL,
	DELIVERY_PIPELINE_RANK,
	DELIVERY_STATUS_CLASS,
	DELIVERY_STATUS_LABEL,
	ORDER_STATUS_CLASS,
	ORDER_STATUS_LABEL,
	type DeliveryStatus,
	type OrderStatus,
} from "@/components/admin/status"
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

import {
	DeliveriesFilterTabs,
	type DeliveryFleetStatusFilter,
	deliveryMatchesStatusFilter,
} from "./deliveries-filter-tabs"
import type { DeliveriesTableRow, DeliveryStatusCounts } from "./types"

const DEFAULT_SORTING: SortingState = [{ id: "updatedAt", desc: true }]
const SEARCH_DEBOUNCE_MS = 300

function deliveryStatusSortValue(status: DeliveryStatus) {
	const rank = DELIVERY_PIPELINE_RANK[status]
	return `${rank.toString().padStart(2, "0")}-${DELIVERY_STATUS_LABEL[status]}`
}

function formatCourierLeg(row: DeliveriesTableRow) {
	const pickup = row.pickupCourierName
	const delivery = row.deliveryCourierName
	if (pickup && delivery) {
		return `${pickup} → ${delivery}`
	}
	if (pickup) return pickup
	if (delivery) return delivery
	return null
}

function formatRouteHint(row: DeliveriesTableRow) {
	if (row.status === "picking-up" || row.status === "pending") {
		return row.pickupAddress ?? row.deliveryAddress
	}
	if (row.status === "delivering") {
		return row.deliveryAddress ?? row.pickupAddress
	}
	return row.deliveryAddress ?? row.pickupAddress
}

const deliveriesTableGlobalFilterFn: FilterFn<DeliveriesTableRow> = (
	row,
	_columnId,
	filterValue,
) => {
	const query = String(filterValue ?? "")
		.trim()
		.toLowerCase()
	if (!query) return true
	const couriers = formatCourierLeg(row.original)
	return (
		row.original.orderNumber.toLowerCase().includes(query) ||
		row.original.clientName.toLowerCase().includes(query) ||
		(couriers?.toLowerCase().includes(query) ?? false) ||
		(row.original.pickupAddress?.toLowerCase().includes(query) ?? false) ||
		(row.original.deliveryAddress?.toLowerCase().includes(query) ?? false)
	)
}

function DeliveriesTableColumnHeader<TData, TValue>({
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
				"-ml-2 h-8 gap-0.5 px-2 font-medium text-foreground transition-transform duration-150 ease-out active:scale-[0.98]",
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

const deliveriesTableColumns: ColumnDef<DeliveriesTableRow>[] = [
	{
		id: "orderNumber",
		accessorKey: "orderNumber",
		enableSorting: true,
		header: ({ column }) => (
			<DeliveriesTableColumnHeader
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
			<DeliveriesTableColumnHeader
				column={column}
				title="Client"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => (
			<span className="block max-w-[12rem] truncate">{row.original.clientName}</span>
		),
	},
	{
		id: "kind",
		accessorKey: "kind",
		enableSorting: true,
		header: ({ column }) => (
			<DeliveriesTableColumnHeader
				column={column}
				title="Run type"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => (
			<span className="text-muted-foreground">{DELIVERY_KIND_LABEL[row.original.kind]}</span>
		),
		meta: { className: "hidden md:table-cell" },
	},
	{
		id: "couriers",
		accessorFn: (row) => formatCourierLeg(row) ?? "",
		enableSorting: true,
		header: ({ column }) => (
			<DeliveriesTableColumnHeader
				column={column}
				title="Couriers"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => {
			const label = formatCourierLeg(row.original)
			return label ? (
				<span className="block max-w-[14rem] truncate">{label}</span>
			) : (
				<span className="text-muted-foreground">Unassigned</span>
			)
		},
		meta: { className: "hidden lg:table-cell" },
	},
	{
		id: "route",
		accessorFn: (row) => formatRouteHint(row) ?? "",
		enableSorting: false,
		header: () => <span className="px-2 font-medium text-foreground">Route</span>,
		cell: ({ row }) => {
			const hint = formatRouteHint(row.original)
			return hint ? (
				<span className="block max-w-3xs truncate text-muted-foreground">{hint}</span>
			) : (
				<span className="text-muted-foreground">No address</span>
			)
		},
		meta: { className: "hidden xl:table-cell" },
	},
	{
		id: "status",
		accessorKey: "status",
		enableSorting: true,
		sortingFn: (rowA, rowB) =>
			deliveryStatusSortValue(rowA.original.status).localeCompare(
				deliveryStatusSortValue(rowB.original.status),
			),
		header: ({ column }) => (
			<DeliveriesTableColumnHeader
				column={column}
				title="Delivery"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => (
			<Badge
				variant="secondary"
				className={cn("font-medium", DELIVERY_STATUS_CLASS[row.original.status])}
			>
				{DELIVERY_STATUS_LABEL[row.original.status]}
			</Badge>
		),
	},
	{
		id: "orderStatus",
		accessorKey: "orderStatus",
		enableSorting: true,
		header: ({ column }) => (
			<DeliveriesTableColumnHeader
				column={column}
				title="Order status"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => {
			const status = row.original.orderStatus
			if (!status) {
				return <span className="text-muted-foreground">—</span>
			}
			return (
				<Badge
					variant="outline"
					className={cn("font-normal", ORDER_STATUS_CLASS[status as OrderStatus])}
				>
					{ORDER_STATUS_LABEL[status as OrderStatus]}
				</Badge>
			)
		},
		meta: { className: "hidden sm:table-cell" },
	},
	{
		id: "updatedAt",
		accessorKey: "updatedAt",
		enableSorting: true,
		sortDescFirst: true,
		header: ({ column }) => (
			<DeliveriesTableColumnHeader
				column={column}
				title="Updated"
				align="right"
				onClick={column.getToggleSortingHandler()}
			/>
		),
		cell: ({ row }) => (
			<span className="tabular-nums text-muted-foreground">
				{format(row.original.updatedAt, "d MMM yyyy, HH:mm")}
			</span>
		),
		meta: { className: "text-right" },
	},
]

type DeliveriesTableProps = {
	deliveries: DeliveriesTableRow[]
	shown: number
	totalDeliveries: number
	counts: DeliveryStatusCounts
	activeTotal: number
}

export function DeliveriesTable({
	deliveries,
	shown,
	totalDeliveries,
	counts,
	activeTotal,
}: DeliveriesTableProps) {
	const router = useRouter()
	const searchId = useId()
	const [isFilterTransitionPending, startFilterTransition] = useTransition()
	const [sorting, setSorting] = useState<SortingState>(DEFAULT_SORTING)
	const [searchInput, setSearchInput] = useState("")
	const [globalFilter, setGlobalFilter] = useState("")
	const [statusFilter, setStatusFilter] = useState<DeliveryFleetStatusFilter>("active")

	useEffect(() => {
		const timer = window.setTimeout(() => {
			startFilterTransition(() => {
				setGlobalFilter(searchInput)
			})
		}, SEARCH_DEBOUNCE_MS)
		return () => window.clearTimeout(timer)
	}, [searchInput])

	const filteredByStatus = useMemo(
		() =>
			deliveries.filter((row) => deliveryMatchesStatusFilter(row.status, statusFilter)),
		[deliveries, statusFilter],
	)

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

	const table = useReactTable({
		data: filteredByStatus,
		columns: deliveriesTableColumns,
		state: { sorting, globalFilter },
		onSortingChange,
		onGlobalFilterChange,
		globalFilterFn: deliveriesTableGlobalFilterFn,
		getCoreRowModel: getCoreRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		getSortedRowModel: getSortedRowModel(),
		enableSortingRemoval: true,
	})

	const filteredRowCount = table.getRowModel().rows.length
	const isFiltering = globalFilter.trim().length > 0
	const isDebouncingSearch = searchInput !== globalFilter
	const isSearchBusy =
		isDebouncingSearch || isFilterTransitionPending

	const openOrder = (id: DeliveriesTableRow["orderId"]) => {
		router.push(`/admin/orders/${id}`)
	}

	const panelMeta = useMemo(() => {
		const statusNote =
			statusFilter === "all"
				? null
				: statusFilter === "active"
					? "active"
					: statusFilter === "on-route"
						? "on route"
						: DELIVERY_STATUS_LABEL[statusFilter as DeliveryStatus].toLowerCase()
		if (isFiltering) {
			const base = `${filteredRowCount} matching · ${filteredByStatus.length} in view`
			return statusNote ? `${base} · ${statusNote}` : base
		}
		if (shown < totalDeliveries) {
			const base = `Newest ${shown} of ${totalDeliveries}`
			return statusNote ? `${base} · ${statusNote}` : base
		}
		const base = `${totalDeliveries} total`
		return statusNote ? `${base} · ${statusNote}` : base
	}, [
		filteredByStatus.length,
		filteredRowCount,
		isFiltering,
		shown,
		statusFilter,
		totalDeliveries,
	])

	return (
		<Panel title="Delivery runs" meta={panelMeta}>
			{deliveries.length === 0 ? (
				<PanelEmpty>
					<Truck className="size-8 text-muted-foreground/80" aria-hidden />
					<p>No delivery records yet. Enable logistics when creating an order.</p>
				</PanelEmpty>
			) : (
				<>
					<div className="space-y-3 border-b border-border px-4 pb-4">
						<DeliveriesFilterTabs
							value={statusFilter}
							onValueChange={setStatusFilter}
							counts={counts}
							total={totalDeliveries}
							activeTotal={activeTotal}
						/>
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
								placeholder="Search order, client, courier, address"
								aria-label="Search deliveries"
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
							<p className="text-[11px] text-muted-foreground" role="status">
								Searching…
							</p>
						) : null}
					</div>
					{filteredRowCount === 0 ? (
						<PanelEmpty>
							<p>
								No deliveries match
								{isFiltering ? ` “${globalFilter.trim()}”` : " this filter"}.
							</p>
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
														: flexRender(
															header.column.columnDef.header,
															header.getContext(),
														)}
												</TableHead>
											)
										})}
									</TableRow>
								))}
							</TableHeader>
							<TableBody>
								{table.getRowModel().rows.map((row) => (
									<TableRow
										key={row.id}
										tabIndex={0}
										role="link"
										aria-label={`Open order ${row.original.orderNumber} delivery`}
										onClick={() => openOrder(row.original.orderId)}
										onKeyDown={(e) => {
											if (e.key === "Enter" || e.key === " ") {
												e.preventDefault()
												openOrder(row.original.orderId)
											}
										}}
										className={cn(
											"cursor-pointer transition-colors duration-150 ease-out",
											"hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none",
											"active:bg-muted/70 motion-reduce:active:bg-muted/50",
										)}
									>
										{row.getVisibleCells().map((cell) => {
											const meta = cell.column.columnDef.meta as
												| { className?: string }
												| undefined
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
				</>
			)}
		</Panel>
	)
}