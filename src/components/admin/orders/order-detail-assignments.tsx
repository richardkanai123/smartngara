"use client"

import { Panel } from "@/components/admin/dashboard/panel"

import { OrderDetailLogisticsSection } from "./order-detail-logistics-section"
import { OrderDetailNextStep } from "./order-detail-next-step"
import { OrderDetailProductionSection } from "./order-detail-production-section"
import type { OrderDetailForAdmin } from "./types"
import { useOrderDetailAssignments } from "./use-order-detail-assignments"

export function OrderDetailAssignments({ order }: { order: OrderDetailForAdmin }) {
	const vm = useOrderDetailAssignments(order)

	return (
		<Panel
			title="Operations"
			meta={vm.closed ? "Closed" : vm.nextAction ? "Action needed" : undefined}
		>
			<div className="flex flex-col">
				<OrderDetailNextStep
					nextAction={vm.nextAction}
					closed={vm.closed}
					pending={vm.pending}
					rackPick={vm.rackPick}
					setRackPick={vm.setRackPick}
					deliveryCourierPick={vm.deliveryCourierPick}
					setDeliveryCourierPick={vm.setDeliveryCourierPick}
					availableRacks={vm.availableRacks}
					selectedRack={vm.selectedRack}
					couriers={vm.couriers}
					selectedDeliveryCourier={vm.selectedDeliveryCourier}
					runNextAction={vm.runNextAction}
					isNextActionSpinner={vm.isNextActionSpinner}
				/>

				<div className="divide-y divide-border">
					<OrderDetailProductionSection
						order={vm.order}
						closed={vm.closed}
						pending={vm.pending}
						canAssignMachine={vm.canAssignMachine}
						canChangeRack={vm.canChangeRack}
						idleMachines={vm.idleMachines}
						availableRacks={vm.availableRacks}
						machinePick={vm.machinePick}
						setMachinePick={vm.setMachinePick}
						rackPick={vm.rackPick}
						setRackPick={vm.setRackPick}
						selectedMachine={vm.selectedMachine}
						selectedRack={vm.selectedRack}
						rackSelectionDirty={vm.rackSelectionDirty}
						onUnassignMachine={vm.onUnassignMachine}
						onAssignMachine={vm.onAssignMachine}
						onChangeRack={vm.onChangeRack}
						onClearRack={vm.onClearRack}
					/>
					<OrderDetailLogisticsSection
						order={vm.order}
						closed={vm.closed}
						pending={vm.pending}
						deliveryKind={vm.deliveryKind}
						showDeliveryCourier={vm.showDeliveryCourier}
						canAssignDeliveryCourier={vm.canAssignDeliveryCourier}
						showPickupReassign={vm.showPickupReassign}
						couriers={vm.couriers}
						pickupCourierPick={vm.pickupCourierPick}
						setPickupCourierPick={vm.setPickupCourierPick}
						deliveryCourierPick={vm.deliveryCourierPick}
						setDeliveryCourierPick={vm.setDeliveryCourierPick}
						selectedPickupCourier={vm.selectedPickupCourier}
						selectedDeliveryCourier={vm.selectedDeliveryCourier}
						onAssignPickupCourier={vm.onAssignPickupCourier}
						onAssignDeliveryCourierManual={vm.onAssignDeliveryCourierManual}
						onClearPickupCourier={vm.onClearPickupCourier}
						onClearDeliveryCourier={vm.onClearDeliveryCourier}
					/>
				</div>
			</div>
		</Panel>
	)
}