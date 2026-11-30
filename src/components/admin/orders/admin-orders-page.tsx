"use client"

import { api } from "@convex/_generated/api"
import { Plus } from "@phosphor-icons/react"
import { useQuery } from "convex/react"
import Link from "next/link"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

import { OrdersPageSummary } from "./orders-page-summary"
import { OrdersTable } from "./orders-table"

function OrdersPageSkeleton() {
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

export function AdminOrdersPage() {
	const overview = useQuery(api.lib.orders.getOrdersOverviewForAdmin)

	if (overview === undefined) {
		return <OrdersPageSkeleton />
	}

	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />

			<header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<h1 className="font-heading text-xl tracking-tight text-foreground">Orders</h1>
					<p className="mt-1 text-xs text-muted-foreground">
						Pipeline summary and full order list
					</p>
				</div>
				<Button
					render={<Link href="/admin/orders/new" />}
					nativeButton={false}
					className="h-9 shrink-0 transition-transform duration-150 ease-out active:scale-[0.97]"
				>
					<Plus data-icon="inline-start" aria-hidden />
					New order
				</Button>
			</header>

			<OrdersPageSummary
				activeTotal={overview.activeTotal}
				totalOrders={overview.totalOrders}
				counts={overview.counts}
			/>

			<OrdersTable
				orders={overview.orders}
				shown={overview.shown}
				totalOrders={overview.totalOrders}
			/>
		</div>
	)
}