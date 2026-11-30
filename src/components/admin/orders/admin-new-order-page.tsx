"use client"

import { api } from "@convex/_generated/api"
import { useQuery } from "convex/react"
import { useState } from "react"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Skeleton } from "@/components/ui/skeleton"

import { CounterClientPanel } from "./counter-client-panel"
import { CounterOrderPanel } from "./counter-order-panel"
import type { SelectedCounterClient } from "./types"

function NewOrderSkeleton() {
	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<Skeleton className="h-5 w-32" />
			<Skeleton className="h-8 w-48" />
			<div className="grid gap-4 lg:grid-cols-2">
				<Skeleton className="h-96 w-full" />
				<Skeleton className="h-96 w-full" />
			</div>
		</div>
	)
}

export function AdminNewOrderPage() {
	const session = useQuery(api.lib.clients.getCounterSession)
	const [selectedClient, setSelectedClient] = useState<SelectedCounterClient | null>(null)

	if (session === undefined) {
		return <NewOrderSkeleton />
	}

	if (session === null) {
		return (
			<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
				<AdminBackLink href="/admin/orders" label="Orders" />
				<p className="text-sm text-muted-foreground">Counter access requires staff or admin role.</p>
			</div>
		)
	}

	return (
		<div className="mx-auto flex w-full max-w-[1680px] flex-col gap-4 p-4 md:p-6">
			<AdminBackLink href="/admin/orders" label="Orders" />

			<header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<h1 className="font-heading text-xl tracking-tight text-foreground">New order</h1>
					<p className="mt-1 text-xs text-muted-foreground">
						Counter drop-off for walk-ins and registered clients
					</p>
				</div>
			</header>

			<div className="grid gap-4 lg:grid-cols-2 lg:items-start">
				<CounterClientPanel
					selected={selectedClient}
					onSelect={setSelectedClient}
					onClear={() => setSelectedClient(null)}
				/>
				<CounterOrderPanel
					client={selectedClient}
					session={session}
					onOrderCreated={() => setSelectedClient(null)}
				/>
			</div>
		</div>
	)
}