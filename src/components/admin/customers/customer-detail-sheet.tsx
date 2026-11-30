"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useQuery } from "convex/react"
import { formatDistanceToNowStrict } from "date-fns"
import Link from "next/link"

import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import {
	ORDER_STATUS_CLASS,
	ORDER_STATUS_LABEL,
} from "@/components/admin/status"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
	Sheet,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

function CustomerFactsSkeleton() {
	return (
		<div className="space-y-3 text-xs" aria-busy="true">
			{Array.from({ length: 5 }).map((_, index) => (
				<Skeleton key={index} className="h-9 w-full rounded-none" />
			))}
		</div>
	)
}

function CustomerOrdersSkeleton() {
	return (
		<div className="space-y-2" aria-busy="true">
			{Array.from({ length: 3 }).map((_, index) => (
				<Skeleton key={index} className="h-14 w-full rounded-none" />
			))}
		</div>
	)
}

function FactSheet({
	rows,
}: {
	rows: { term: string; value: string; valueClassName?: string }[]
}) {
	return (
		<dl className="grid gap-3 text-xs">
			{rows.map((row) => (
				<div
					key={row.term}
					className="flex items-baseline justify-between gap-4 border-b border-dashed border-border/80 pb-3 last:border-0 last:pb-0"
				>
					<dt className="shrink-0 text-muted-foreground">{row.term}</dt>
					<dd
						className={cn(
							"min-w-0 text-right font-medium tabular-nums wrap-break-word",
							row.valueClassName,
						)}
					>
						{row.value}
					</dd>
				</div>
			))}
		</dl>
	)
}

type CustomerDetailSheetProps = {
	clientId: Id<"clients"> | null
	open: boolean
	onOpenChange: (open: boolean) => void
}

export function CustomerDetailSheet({
	clientId,
	open,
	onOpenChange,
}: CustomerDetailSheetProps) {
	const detail = useQuery(
		api.lib.clients.getClientDetailForAdmin,
		clientId && open ? { clientId } : "skip",
	)

	const loading = clientId !== null && open && detail === undefined
	const client = detail?.client
	const orders = detail?.orders ?? []
	const orderMeta =
		orders.length === 0 ? "No orders" : `${orders.length} shown (newest first)`

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent
				side="right"
				className="flex w-full flex-col gap-0 overflow-y-auto border-l border-border bg-background sm:max-w-md"
			>
				<SheetHeader className="border-b border-border pb-4">
					<SheetTitle className="text-base font-semibold">
						{loading ? "Loading customer" : client?.name ?? "Customer"}
					</SheetTitle>
					{client ? (
						<div className="mt-1.5 flex flex-wrap items-center gap-2">
							<Badge variant={client.isWalkIn ? "secondary" : "outline"}>
								{client.isWalkIn ? "Walk-in" : "Registered"}
							</Badge>
							<span className="text-[11px] text-muted-foreground">
								Added {formatDistanceToNowStrict(client.createdAt, { addSuffix: true })}
							</span>
						</div>
					) : null}
				</SheetHeader>

				<div className="flex flex-1 flex-col gap-6 px-4 py-4">
					<section aria-label="Contact details">
						<p className="mb-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
							Contact
						</p>
						{loading ? (
							<CustomerFactsSkeleton />
						) : client ? (
							<FactSheet
								rows={[
									{ term: "Name", value: client.name },
									{
										term: "Phone",
										value: client.phone && client.phone.length > 0 ? client.phone : "None",
										valueClassName:
											!client.phone || client.phone.length === 0
												? "text-muted-foreground font-normal"
												: undefined,
									},
									{
										term: "Email",
										value: client.email && client.email.length > 0 ? client.email : "None",
										valueClassName:
											!client.email || client.email.length === 0
												? "text-muted-foreground font-normal"
												: undefined,
									},
									{
										term: "Orders",
										value: String(detail?.orderCount ?? 0),
										valueClassName: "tabular-nums",
									},
								]}
							/>
						) : (
							<p className="text-xs text-muted-foreground">Customer not found.</p>
						)}
					</section>

					<Separator />

					<section className="min-h-0 flex-1" aria-label="Customer orders">
						{loading ? (
							<>
								<p className="mb-3 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
									Orders
								</p>
								<CustomerOrdersSkeleton />
							</>
						) : (
							<Panel title="Orders" meta={orderMeta} className="border-0 bg-transparent p-0 shadow-none">
								{orders.length === 0 ? (
									<PanelEmpty>
										<p className="text-xs">No orders for this customer yet.</p>
									</PanelEmpty>
								) : (
									<ul className="space-y-0">
										{orders.map((order) => (
											<li
												key={order.id}
												className="flex items-start justify-between gap-3 border-b border-dashed border-border/80 py-3 last:border-0"
											>
												<div className="min-w-0 space-y-1">
													<Link
														href={`/admin/orders/${order.id}`}
														className="text-sm font-medium text-primary underline-offset-4 hover:underline"
													>
														{order.orderNumber}
													</Link>
													<p className="text-[11px] text-muted-foreground">
														{formatDistanceToNowStrict(order.createdAt, { addSuffix: true })}
													</p>
												</div>
												<Badge
													variant="outline"
													className={cn("shrink-0", ORDER_STATUS_CLASS[order.status])}
												>
													{ORDER_STATUS_LABEL[order.status] ?? order.status}
												</Badge>
											</li>
										))}
									</ul>
								)}
							</Panel>
						)}
					</section>
				</div>

				{client ? (
					<SheetFooter className="border-t border-border p-5">
						<Button
							render={<Link href="/admin/orders/new" />}
							nativeButton={false}
							className="w-full active:scale-[0.97] sm:w-auto"
						>
							New counter order
						</Button>
					</SheetFooter>
				) : null}
			</SheetContent>
		</Sheet>
	)
}