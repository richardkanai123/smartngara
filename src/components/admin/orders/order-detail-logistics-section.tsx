"use client"

import type { Id } from "@convex/_generated/dataModel"

import { Button } from "@/components/ui/button"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

import { DELIVERY_KIND_LABEL, needsPickupLeg } from "./order-assignment-helpers"
import {
	OrderAssignmentRow,
	OrderAssignmentSectionTitle,
} from "./order-assignment-primitives"
import type { OrderDetailAssignmentsViewModel } from "./use-order-detail-assignments"

type OrderDetailLogisticsSectionProps = Pick<
	OrderDetailAssignmentsViewModel,
	| "order"
	| "closed"
	| "pending"
	| "deliveryKind"
	| "showDeliveryCourier"
	| "canAssignDeliveryCourier"
	| "showPickupReassign"
	| "couriers"
	| "pickupCourierPick"
	| "setPickupCourierPick"
	| "deliveryCourierPick"
	| "setDeliveryCourierPick"
	| "selectedPickupCourier"
	| "selectedDeliveryCourier"
> & {
	onAssignPickupCourier: () => void
	onAssignDeliveryCourierManual: () => void
	onClearPickupCourier: () => void
	onClearDeliveryCourier: () => void
}

export function OrderDetailLogisticsSection({
	order,
	closed,
	pending,
	deliveryKind,
	showDeliveryCourier,
	canAssignDeliveryCourier,
	showPickupReassign,
	couriers,
	pickupCourierPick,
	setPickupCourierPick,
	deliveryCourierPick,
	setDeliveryCourierPick,
	selectedPickupCourier,
	selectedDeliveryCourier,
	onAssignPickupCourier,
	onAssignDeliveryCourierManual,
	onClearPickupCourier,
	onClearDeliveryCourier,
}: OrderDetailLogisticsSectionProps) {
	return (
		<section className="px-4 py-4">
			<OrderAssignmentSectionTitle>Logistics</OrderAssignmentSectionTitle>
			<div className="mt-3 space-y-4">
				{!order.requiresLogistics ? (
					<p className="text-xs text-muted-foreground">
						Counter pickup. Customer collects at the shop when ready.
					</p>
				) : !order.delivery ? (
					<p className="text-xs text-muted-foreground">
						No delivery record on file. Re-create with logistics at the counter.
					</p>
				) : (
					<>
						<dl className="grid gap-2 text-xs sm:grid-cols-2">
							<div>
								<dt className="text-muted-foreground">Type</dt>
								<dd className="font-medium">{DELIVERY_KIND_LABEL[order.delivery.kind]}</dd>
							</div>
							<div>
								<dt className="text-muted-foreground">Leg status</dt>
								<dd className="font-medium capitalize">
									{order.delivery.status.replace(/-/g, " ")}
								</dd>
							</div>
							{order.delivery.pickupAddress ? (
								<div className="sm:col-span-2">
									<dt className="text-muted-foreground">Pickup</dt>
									<dd className="font-medium">{order.delivery.pickupAddress}</dd>
								</div>
							) : null}
							{order.delivery.deliveryAddress ? (
								<div className="sm:col-span-2">
									<dt className="text-muted-foreground">Drop-off</dt>
									<dd className="font-medium">{order.delivery.deliveryAddress}</dd>
								</div>
							) : null}
						</dl>

						{deliveryKind && needsPickupLeg(deliveryKind) ? (
							<div className="space-y-3">
								<OrderAssignmentRow
									label="Pickup courier"
									value={order.delivery.pickupCourier?.name ?? "Unassigned"}
									action={
										order.delivery.pickupCourier ? (
											<Button
												type="button"
												variant="ghost"
												size="sm"
												disabled={closed || pending !== null}
												onClick={() => void onClearPickupCourier()}
											>
												Clear
											</Button>
										) : undefined
									}
								/>
								{!closed && showPickupReassign ? (
									<div className="flex flex-col gap-2 sm:flex-row">
										<Select
											value={pickupCourierPick ?? null}
											onValueChange={(value) => setPickupCourierPick(value as Id<"couriers">)}
										>
											<SelectTrigger className="h-10 w-full sm:flex-1">
												{pickupCourierPick && selectedPickupCourier ? (
													<span className="line-clamp-1 flex-1 text-left">
														{selectedPickupCourier.name}
													</span>
												) : (
													<SelectValue placeholder="Pickup courier" />
												)}
											</SelectTrigger>
											<SelectContent>
												{(couriers ?? []).map((courier) => (
													<SelectItem key={courier.id} value={courier.id}>
														{courier.name} · {courier.vehicle}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
										<Button
											type="button"
											disabled={!pickupCourierPick || pending !== null}
											onClick={() => void onAssignPickupCourier()}
										>
											Assign
										</Button>
									</div>
								) : null}
							</div>
						) : null}

						{showDeliveryCourier ? (
							<div
								className={cn(
									"space-y-3",
									deliveryKind && needsPickupLeg(deliveryKind) && "border-t border-border pt-4",
								)}
							>
								<OrderAssignmentRow
									label="Delivery courier"
									value={order.delivery?.deliveryCourier?.name ?? "Unassigned"}
									action={
										order.delivery?.deliveryCourier ? (
											<Button
												type="button"
												variant="ghost"
												size="sm"
												disabled={closed || pending !== null}
												onClick={() => void onClearDeliveryCourier()}
											>
												Clear
											</Button>
										) : undefined
									}
								/>
								{!closed && !order.delivery?.deliveryCourier ? (
									canAssignDeliveryCourier ? (
										<div className="flex flex-col gap-2 sm:flex-row">
											<Select
												value={deliveryCourierPick ?? null}
												onValueChange={(value) =>
													setDeliveryCourierPick(value as Id<"couriers">)
												}
											>
												<SelectTrigger className="h-10 w-full sm:flex-1">
													{deliveryCourierPick && selectedDeliveryCourier ? (
														<span className="line-clamp-1 flex-1 text-left">
															{selectedDeliveryCourier.name}
														</span>
													) : (
														<SelectValue placeholder="Delivery courier" />
													)}
												</SelectTrigger>
												<SelectContent>
													{(couriers ?? []).map((courier) => (
														<SelectItem key={courier.id} value={courier.id}>
															{courier.name} · {courier.vehicle}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
											<Button
												type="button"
												disabled={!deliveryCourierPick || pending !== null}
												onClick={() => void onAssignDeliveryCourierManual()}
											>
												Assign
											</Button>
										</div>
									) : (
										<p className="text-[11px] text-muted-foreground">
											Available after the order is marked ready.
										</p>
									)
								) : null}
							</div>
						) : null}
					</>
				)}
			</div>
		</section>
	)
}