"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useMutation, useQuery } from "convex/react"
import { useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { Panel } from "@/components/admin/dashboard/panel"
import { MachineStatusChip } from "@/components/admin/machine-status-chip"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"

import type { OrderDetailForAdmin } from "./types"

export function OrderDetailAssignments({
	order,
}: {
	order: OrderDetailForAdmin
}) {
	const assignMachine = useMutation(api.lib.machines.assignOrderToMachine)
	const unassignMachine = useMutation(api.lib.machines.unassignOrderFromMachine)
	const assignCourier = useMutation(api.lib.deliveries.assignCourierToOrder)
	const clearCourier = useMutation(api.lib.deliveries.clearCourierFromOrder)

	const idleMachines = useQuery(api.lib.machines.listIdleMachines)
	const couriers = useQuery(api.lib.deliveries.listCouriersForDispatch)

	const [machinePick, setMachinePick] = useState<Id<"machines"> | undefined>()
	const [pickupCourierPick, setPickupCourierPick] = useState<Id<"couriers"> | undefined>()
	const [deliveryCourierPick, setDeliveryCourierPick] = useState<Id<"couriers"> | undefined>()
	const [pending, setPending] = useState<
		"machine-assign" | "machine-unassign" | "pickup" | "delivery" | "clear-pickup" | "clear-delivery" | null
	>(null)
	const lockRef = useRef(false)

	const closed = order.status === "cancelled" || order.status === "delivered"
	const canAssignMachine = !closed && !order.machine

	const selectedMachine = useMemo(
		() => (machinePick ? idleMachines?.find((m) => m._id === machinePick) : undefined),
		[machinePick, idleMachines],
	)

	const selectedPickupCourier = useMemo(
		() => (pickupCourierPick ? couriers?.find((c) => c.id === pickupCourierPick) : undefined),
		[pickupCourierPick, couriers],
	)

	const selectedDeliveryCourier = useMemo(
		() => (deliveryCourierPick ? couriers?.find((c) => c.id === deliveryCourierPick) : undefined),
		[deliveryCourierPick, couriers],
	)

	async function runAction<T>(kind: NonNullable<typeof pending>, work: () => Promise<T>) {
		if (lockRef.current) return
		lockRef.current = true
		setPending(kind)
		try {
			await work()
			toast.success("Updated")
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Update failed")
		} finally {
			lockRef.current = false
			setPending(null)
		}
	}

	return (
		<div className="grid gap-4 lg:grid-cols-2">
			<Panel title="Machine">
				<div className="space-y-4 px-4 pb-4">
					{order.machine ? (
						<div className="flex flex-wrap items-center justify-between gap-2 border border-border bg-muted/20 px-3 py-3">
							<div>
								<p className="text-sm font-semibold">{order.machine.title}</p>
								<div className="mt-1">
									<MachineStatusChip status={order.machine.status} />
								</div>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								disabled={closed || pending !== null}
								onClick={() =>
									void runAction("machine-unassign", () =>
										unassignMachine({ machineId: order.machine!.id }),
									)
								}
							>
								{pending === "machine-unassign" ? <Spinner className="size-4" /> : "Unassign"}
							</Button>
						</div>
					) : (
						<p className="text-xs text-muted-foreground">No machine assigned.</p>
					)}

					{canAssignMachine ? (
						<Field>
							<FieldLabel>Assign idle machine</FieldLabel>
							<Select
								value={machinePick ?? null}
								onValueChange={(value) => setMachinePick(value as Id<"machines">)}
							>
								<SelectTrigger className="h-10 w-full">
									{machinePick && selectedMachine ? (
										<span className="line-clamp-1 flex-1 text-left">{selectedMachine.title}</span>
									) : (
										<SelectValue placeholder="Choose machine" />
									)}
								</SelectTrigger>
								<SelectContent>
									{(idleMachines ?? []).length === 0 ? (
										<p className="px-2 py-2 text-xs text-muted-foreground">No idle machines</p>
									) : (
										idleMachines?.map((machine) => (
											<SelectItem key={machine._id} value={machine._id}>
												{machine.title}
											</SelectItem>
										))
									)}
								</SelectContent>
							</Select>
							<FieldDescription>Only idle machines with no active order are listed.</FieldDescription>
							<Button
								type="button"
								className="mt-2 w-full"
								disabled={!machinePick || pending !== null}
								onClick={() =>
									void runAction("machine-assign", () =>
										assignMachine({
											machineId: machinePick!,
											orderId: order.id,
										}),
									)
								}
							>
								{pending === "machine-assign" ? <Spinner className="size-4" /> : "Assign machine"}
							</Button>
						</Field>
					) : null}
				</div>
			</Panel>

			<Panel title="Courier">
				<div className="space-y-4 px-4 pb-4">
					{!order.requiresLogistics ? (
						<p className="text-xs text-muted-foreground">
							This order was marked counter pickup only. Logistics is not required.
						</p>
					) : (
						<>
							<div className="space-y-3 border border-border bg-muted/20 p-3">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div>
										<p className="text-[11px] font-medium text-muted-foreground">Pickup courier</p>
										<p className="text-sm font-semibold">
											{order.delivery?.pickupCourier?.name ?? "Unassigned"}
										</p>
									</div>
									{order.delivery?.pickupCourier ? (
										<Button
											type="button"
											variant="ghost"
											size="sm"
											disabled={closed || pending !== null}
											onClick={() =>
												void runAction("clear-pickup", () =>
													clearCourier({ orderId: order.id, leg: "pickup" }),
												)
											}
										>
											Clear
										</Button>
									) : null}
								</div>
								{!closed && !order.delivery?.pickupCourier ? (
									<div className="flex flex-col gap-2 sm:flex-row">
										<Select
											value={pickupCourierPick ?? null}
											onValueChange={(value) =>
												setPickupCourierPick(value as Id<"couriers">)
											}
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
											onClick={() =>
												void runAction("pickup", () =>
													assignCourier({
														orderId: order.id,
														leg: "pickup",
														courierId: pickupCourierPick!,
													}),
												)
											}
										>
											Assign
										</Button>
									</div>
								) : null}
							</div>

							<div className="space-y-3 border border-border bg-muted/20 p-3">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<div>
										<p className="text-[11px] font-medium text-muted-foreground">Delivery courier</p>
										<p className="text-sm font-semibold">
											{order.delivery?.deliveryCourier?.name ?? "Unassigned"}
										</p>
									</div>
									{order.delivery?.deliveryCourier ? (
										<Button
											type="button"
											variant="ghost"
											size="sm"
											disabled={closed || pending !== null}
											onClick={() =>
												void runAction("clear-delivery", () =>
													clearCourier({ orderId: order.id, leg: "delivery" }),
												)
											}
										>
											Clear
										</Button>
									) : null}
								</div>
								{!closed && !order.delivery?.deliveryCourier ? (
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
											onClick={() =>
												void runAction("delivery", () =>
													assignCourier({
														orderId: order.id,
														leg: "delivery",
														courierId: deliveryCourierPick!,
													}),
												)
											}
										>
											Assign
										</Button>
									</div>
								) : null}
							</div>

							{order.delivery ? (
								<p className="text-[11px] text-muted-foreground">
									Delivery status: {order.delivery.status.replace(/-/g, " ")}
								</p>
							) : (
								<p className="text-[11px] text-muted-foreground">
									Assigning a courier creates the delivery record for this order.
								</p>
							)}
						</>
					)}
				</div>
			</Panel>
		</div>
	)
}