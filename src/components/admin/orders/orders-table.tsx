"use client"

import type { Doc } from "@convex/_generated/dataModel"
import { ArrowDown, ArrowUp, CaretUpDown } from "@phosphor-icons/react"
import {
	type Column,
	type ColumnDef,
	type SortingState,
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	useReactTable,
} from "@tanstack/react-table"
import { format } from "date-fns"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"

import { ORDER_STATUS_CLASS, ORDER_STATUS_LABEL } from "@/components/admin/status"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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

const ORDER_PIPELINE_RANK: Record<string, number> = {
	pending: 0,
	in_transit: 1,
	received: 2,
	processing: 3,
	ready_for_pickup: 4,
	in_delivery: 5,
	delivered: 6,
	cancelled: 7,
}

function statusSortValue(status: string) {
	const rank = ORDER_PIPELINE_RANK[status] ?? 50
	const label = ORDER_STATUS_LABEL[status] ?? status
	return `${rank.toString().padStart(2, "0")}-${label}`
}

function OrdersTableColumnHeader<TData, TValue>({
	column,
	title,
	align = "left",
}: {
	column: Column<TData, TValue>
	title: string
	align?: "left" | "right"
}) {
	const sorted = column.getIsSorted()

	return (
		<Button
			type="button"
			variant="ghost"
			size="sm"
			className={cn(
				"-ml-2 h-8 gap-0.5 px-2 font-medium text-foreground",
				align === "right" && "ml-auto",
			)}
			onClick={() => column.toggleSorting(sorted === "asc")}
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
		</Button>
	)
}

type OrdersTableProps = {
	orders: OrdersTableRow[]
	shown: number
	totalOrders: number
}

export function OrdersTable({ orders, shown, totalOrders }: OrdersTableProps) {
	const router = useRouter()
	const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }])

	const columns = useMemo<ColumnDef<OrdersTableRow>[]>(
		() => [
			{
				id: "orderNumber",
				accessorKey: "orderNumber",
				header: ({ column }) => <OrdersTableColumnHeader column={column} title="Order" />,
				cell: ({ row }) => (
					<span className="font-medium tabular-nums">{row.original.orderNumber}</span>
				),
			},
			{
				id: "clientName",
				accessorKey: "clientName",
				header: ({ column }) => <OrdersTableColumnHeader column={column} title="Client" />,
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
				header: ({ column }) => (
					<OrdersTableColumnHeader column={column} title="Items" />
				),
				cell: ({ row }) => (
					<span className="tabular-nums">{row.original.itemCount}</span>
				),
				meta: { className: "hidden md:table-cell" },
			},
			{
				id: "staffName",
				accessorKey: "staffName",
				header: ({ column }) => (
					<OrdersTableColumnHeader column={column} title="Handled by" />
				),
				cell: ({ row }) => (
					<span className="block max-w-[10rem] truncate">{row.original.staffName}</span>
				),
				meta: { className: "hidden lg:table-cell" },
			},
			{
				id: "status",
				accessorKey: "status",
				sortingFn: (rowA, rowB) =>
					statusSortValue(rowA.original.status).localeCompare(
						statusSortValue(rowB.original.status),
					),
				header: ({ column }) => <OrdersTableColumnHeader column={column} title="Status" />,
				cell: ({ row }) => (
					<Badge
						variant="secondary"
						className={cn(
							"font-medium",
							ORDER_STATUS_CLASS[row.original.status] ?? "text-foreground",
						)}
					>
						{ORDER_STATUS_LABEL[row.original.status] ?? row.original.status}
					</Badge>
				),
			},
			{
				id: "createdAt",
				accessorKey: "createdAt",
				header: ({ column }) => (
					<OrdersTableColumnHeader column={column} title="Created" align="right" />
				),
				cell: ({ row }) => (
					<span className="tabular-nums text-muted-foreground">
						{format(row.original.createdAt, "d MMM yyyy, HH:mm")}
					</span>
				),
				meta: { className: "text-right" },
			},
		],
		[],
	)

	const table = useReactTable({
		data: orders,
		columns,
		state: { sorting },
		onSortingChange: setSorting,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
	})

	const openOrder = (id: OrdersTableRow["id"]) => {
		router.push(`/admin/orders/${id}`)
	}

	return (
		<Panel
			title="All orders"
			meta={
				shown < totalOrders
					? `Newest ${shown} of ${totalOrders}`
					: `${totalOrders} total`
			}
		>
			{orders.length === 0 ? (
				<PanelEmpty>
					<p>No orders yet. Use New order to record a counter drop-off.</p>
				</PanelEmpty>
			) : (
				<Table>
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
						{table.getRowModel().rows.map((row) => (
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
		</Panel>
	)
}