"use client"

import { api } from "@convex/_generated/api"
import { Plus } from "@phosphor-icons/react"
import { useConvexAuth, useQuery } from "convex/react"
import dynamic from "next/dynamic"
import Link from "next/link"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

import { OrdersPageSummary } from "./orders-page-summary"
import { OrdersPageSkeleton } from "./orders-page-skeleton"

const OrdersTable = dynamic(
	() => import("./orders-table").then((module) => ({ default: module.OrdersTable })),
	{
		loading: () => <Skeleton className="h-96 w-full rounded-none" />,
	},
)

export function AdminOrdersPage() {
	const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
	const overview = useQuery(
		api.lib.orders.getOrdersOverviewForAdmin,
		isAuthenticated ? {} : "skip",
	)

	if (isAuthLoading || !isAuthenticated || overview === undefined) {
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