"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useConvexAuth, useQuery } from "convex/react"
import dynamic from "next/dynamic"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Skeleton } from "@/components/ui/skeleton"

import { OrderDetailHeader } from "./order-detail-header"
import { OrderDetailLineItems } from "./order-detail-line-items"
import {
	OrderDetailNotFound,
	OrderDetailSkeleton,
} from "./order-detail-skeleton"
import { OrderDetailBillingSection } from "./order-detail-billing-section"
import { OrderDetailSummary } from "./order-detail-summary"

const OrderDetailAssignments = dynamic(
	() =>
		import("./order-detail-assignments").then((module) => ({
			default: module.OrderDetailAssignments,
		})),
	{
		loading: () => <Skeleton className="h-72 w-full rounded-none" />,
	},
)

export function AdminOrderDetailPage({ orderId }: { orderId: string }) {
	const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
	const detail = useQuery(
		api.lib.orders.getOrderDetailForAdmin,
		isAuthenticated ? { orderId: orderId as Id<"orders"> } : "skip",
	)

	if (isAuthLoading || !isAuthenticated || detail === undefined) {
		return <OrderDetailSkeleton />
	}

	if (detail === null) {
		return <OrderDetailNotFound />
	}

	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin/orders" label="Orders" />

			<OrderDetailHeader detail={detail} />

			<div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
				<div className="flex min-w-0 flex-col gap-4">
					<OrderDetailAssignments order={detail} />
					<OrderDetailLineItems detail={detail} />
				</div>
				<aside className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-[calc(var(--app-header-space)+1rem)]">
					<OrderDetailBillingSection detail={detail} />
					<OrderDetailSummary detail={detail} />
				</aside>
			</div>
		</div>
	)
}