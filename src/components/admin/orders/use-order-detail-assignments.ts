"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import {
	invoiceAllowsHandoff,
	needsPickupLeg,
	needsReturnDelivery,
	resolveOrderNextAction,
	type OrderNextAction,
} from "./order-assignment-helpers"
import type { OrderDetailForAdmin } from "./types"

export type OrderAssignmentPending =
	| "machine-assign"
	| "machine-unassign"
	| "rack-assign"
	| "pickup"
	| "delivery"
	| "clear-pickup"
	| "clear-delivery"
	| "arrived"
	| "ready"
	| "complete"
	| null

export function useOrderDetailAssignments(order: OrderDetailForAdmin) {
	const { isAuthenticated } = useConvexAuth()
	const authArgs = isAuthenticated ? {} : ("skip" as const)
	const assignMachine = useMutation(api.lib.machines.assignOrderToMachine)
	const unassignMachine = useMutation(api.lib.machines.unassignOrderFromMachine)
	const assignOrderToRack = useMutation(api.lib.orders.assignOrderToRack)
	const clearOrderRack = useMutation(api.lib.orders.clearOrderRack)
	const assignCourier = useMutation(api.lib.deliveries.assignCourierToOrder)
	const clearCourier = useMutation(api.lib.deliveries.clearCourierFromOrder)
	const markPickupArrived = useMutation(api.lib.deliveries.markPickupArrivedAtShop)
	const markReady = useMutation(api.lib.deliveries.markOrderReadyForPickup)
	const markComplete = useMutation(api.lib.deliveries.markDeliveryComplete)

	const idleMachines = useQuery(api.lib.machines.listIdleMachines, authArgs)
	const availableRacks = useQuery(api.lib.racks.listAvailableRacks, authArgs)
	const couriers = useQuery(api.lib.deliveries.listCouriersForDispatch, authArgs)

	const [machinePick, setMachinePick] = useState<Id<"machines"> | undefined>()
	const [rackPick, setRackPick] = useState<Id<"racks"> | undefined>()
	const [pickupCourierPick, setPickupCourierPick] = useState<Id<"couriers"> | undefined>()
	const [deliveryCourierPick, setDeliveryCourierPick] = useState<Id<"couriers"> | undefined>()
	const [pending, setPending] = useState<OrderAssignmentPending>(null)
	const lockRef = useRef(false)

	const closed = order.status === "cancelled" || order.status === "delivered"
	const nextAction = resolveOrderNextAction(order)
	const canAssignMachine =
		!closed &&
		!order.machine &&
		(order.status === "pending" || order.status === "processing")
	const canChangeRack = !closed && !order.machine && order.status !== "on-delivery"
	const deliveryKind = order.delivery?.kind
	const showDeliveryCourier =
		order.requiresLogistics &&
		deliveryKind !== undefined &&
		needsReturnDelivery(deliveryKind)
	const canAssignDeliveryCourier =
		showDeliveryCourier && order.status === "ready-for-pickup"
	const showPickupReassign =
		order.requiresLogistics &&
		deliveryKind !== undefined &&
		needsPickupLeg(deliveryKind) &&
		!order.delivery?.pickupCourier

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

	const selectedRack = useMemo(() => {
		const id = rackPick ?? order.rack?.id
		if (!id) return undefined
		const fromList = availableRacks?.find((r) => r.id === id)
		if (fromList) return fromList
		if (order.rack?.id === id) {
			return {
				id: order.rack.id,
				label: order.rack.label,
				location: order.rack.location,
			}
		}
		return undefined
	}, [rackPick, order.rack, availableRacks])

	const rackSelectionDirty = useMemo(
		() => rackPick !== undefined && rackPick !== order.rack?.id,
		[rackPick, order.rack?.id],
	)

	async function runAction<T>(kind: NonNullable<OrderAssignmentPending>, work: () => Promise<T>) {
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

	async function runNextAction() {
		if (!nextAction) return
		switch (nextAction.kind) {
			case "arrived":
				await runAction("arrived", () => markPickupArrived({ orderId: order.id }))
				break
			case "unassign-machine":
				if (!order.machine) return
				await runAction("machine-unassign", () =>
					unassignMachine({ machineId: order.machine!.id }),
				)
				break
			case "ready":
				if (!order.invoice) {
					toast.error("Issue an invoice before marking this order ready")
					return
				}
				await runAction("ready", async () => {
					const result = await markReady({ orderId: order.id })
					if (result.needsDeliveryDispatch) {
						toast.message("Assign a delivery courier in the next step.")
					}
					return result
				})
				break
			case "assign-delivery":
				if (!deliveryCourierPick) {
					toast.error("Choose a delivery courier")
					return
				}
				await runAction("delivery", () =>
					assignCourier({
						orderId: order.id,
						leg: "delivery",
						courierId: deliveryCourierPick,
					}),
				)
				setDeliveryCourierPick(undefined)
				break
			case "complete":
				if (nextAction.disabled || !invoiceAllowsHandoff(order)) {
					toast.error(
						order.invoice
							? "Invoice must be paid in full before handoff."
							: "Issue an invoice before marking ready.",
					)
					return
				}
				await runAction("complete", () => markComplete({ orderId: order.id }))
				break
		}
	}

	function isNextActionSpinner(next: OrderNextAction) {
		return pending === next.kind || (next.kind === "unassign-machine" && pending === "machine-unassign")
	}

	function onUnassignMachine() {
		if (!order.machine) return
		return runAction("machine-unassign", () =>
			unassignMachine({ machineId: order.machine!.id }),
		)
	}

	function onAssignMachine() {
		if (!machinePick) return
		return runAction("machine-assign", () =>
			assignMachine({
				machineId: machinePick,
				orderId: order.id,
			}),
		)
	}

	function onAssignPickupCourier() {
		if (!pickupCourierPick) return
		return runAction("pickup", () =>
			assignCourier({
				orderId: order.id,
				leg: "pickup",
				courierId: pickupCourierPick,
			}),
		)
	}

	function onAssignDeliveryCourierManual() {
		if (!deliveryCourierPick) return
		return runAction("delivery", () =>
			assignCourier({
				orderId: order.id,
				leg: "delivery",
				courierId: deliveryCourierPick,
			}),
		)
	}

	function onClearPickupCourier() {
		return runAction("clear-pickup", () =>
			clearCourier({ orderId: order.id, leg: "pickup" }),
		)
	}

	function onClearDeliveryCourier() {
		return runAction("clear-delivery", () =>
			clearCourier({ orderId: order.id, leg: "delivery" }),
		)
	}

	function onChangeRack() {
		if (!rackPick) {
			toast.error("Choose a staging rack")
			return
		}
		if (rackPick === order.rack?.id) {
			toast.error("Choose a different rack")
			return
		}
		return runAction("rack-assign", async () => {
			const result = await assignOrderToRack({ orderId: order.id, rackId: rackPick })
			setRackPick(undefined)
			return result
		})
	}

	function onClearRack() {
		return runAction("rack-assign", async () => {
			const result = await clearOrderRack({ orderId: order.id })
			setRackPick(undefined)
			return result
		})
	}

	return {
		order,
		closed,
		nextAction,
		pending,
		canAssignMachine,
		canChangeRack,
		deliveryKind,
		showDeliveryCourier,
		canAssignDeliveryCourier,
		showPickupReassign,
		idleMachines,
		availableRacks,
		couriers,
		machinePick,
		setMachinePick,
		rackPick,
		setRackPick,
		pickupCourierPick,
		setPickupCourierPick,
		deliveryCourierPick,
		setDeliveryCourierPick,
		selectedMachine,
		selectedPickupCourier,
		selectedDeliveryCourier,
		selectedRack,
		rackSelectionDirty,
		runAction,
		runNextAction,
		isNextActionSpinner,
		onUnassignMachine,
		onAssignMachine,
		onAssignPickupCourier,
		onAssignDeliveryCourierManual,
		onClearPickupCourier,
		onClearDeliveryCourier,
		onChangeRack,
		onClearRack,
	}
}

export type OrderDetailAssignmentsViewModel = ReturnType<typeof useOrderDetailAssignments>