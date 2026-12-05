"use client"

import { api } from "@convex/_generated/api"
import { useConvexAuth, useQuery } from "convex/react"
import dynamic from "next/dynamic"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Skeleton } from "@/components/ui/skeleton"

import { DeliveriesPageSummary } from "./deliveries-page-summary"
import { DeliveriesPageSkeleton } from "./deliveries-page-skeleton"

const DeliveriesTable = dynamic(
	() => import("./deliveries-table").then((module) => ({ default: module.DeliveriesTable })),
	{
		loading: () => <Skeleton className="h-96 w-full rounded-none" />,
	},
)

export function AdminDeliveriesPage() {
	const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
	const overview = useQuery(
		api.lib.deliveries.getDeliveriesOverviewForAdmin,
		isAuthenticated ? {} : "skip",
	)

	if (isAuthLoading || !isAuthenticated || overview === undefined) {
		return <DeliveriesPageSkeleton />
	}

	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin" label="Dashboard" />

			<header>
				<h1 className="font-heading text-xl tracking-tight text-foreground">Deliveries</h1>
				<p className="mt-1 text-xs text-muted-foreground">
					Pickup and return legs tied to orders — open a row to dispatch or close a run
				</p>
			</header>

			<DeliveriesPageSummary
				activeTotal={overview.activeTotal}
				totalDeliveries={overview.totalDeliveries}
				counts={overview.counts}
			/>

			<DeliveriesTable
				deliveries={overview.deliveries}
				shown={overview.shown}
				totalDeliveries={overview.totalDeliveries}
				counts={overview.counts}
				activeTotal={overview.activeTotal}
			/>
		</div>
	)
}