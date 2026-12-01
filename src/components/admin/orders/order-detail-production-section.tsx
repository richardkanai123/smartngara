"use client"

import { useMemo } from "react"

import type { Id } from "@convex/_generated/dataModel"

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

import {
	OrderAssignmentRow,
	OrderAssignmentSectionTitle,
} from "./order-assignment-primitives"
import type { OrderDetailAssignmentsViewModel } from "./use-order-detail-assignments"

type OrderDetailProductionSectionProps = Pick<
	OrderDetailAssignmentsViewModel,
	| "order"
	| "closed"
	| "pending"
	| "canAssignMachine"
	| "canChangeRack"
	| "idleMachines"
	| "availableRacks"
	| "machinePick"
	| "setMachinePick"
	| "rackPick"
	| "setRackPick"
	| "selectedMachine"
	| "selectedRack"
> & {
	onUnassignMachine: () => void
	onAssignMachine: () => void
	onChangeRack: () => void
	onClearRack: () => void
}

export function OrderDetailProductionSection({
	order,
	closed,
	pending,
	canAssignMachine,
	canChangeRack,
	idleMachines,
	availableRacks,
	machinePick,
	setMachinePick,
	rackPick,
	setRackPick,
	selectedMachine,
	selectedRack,
	onUnassignMachine,
	onAssignMachine,
	onChangeRack,
	onClearRack,
}: OrderDetailProductionSectionProps) {
	const rackOptions = useMemo(() => {
		const base = availableRacks ?? []
		if (order.rack && !base.some((r) => r.id === order.rack!.id)) {
			return [
				{
					id: order.rack.id,
					label: order.rack.label,
					location: order.rack.location,
				},
				...base,
			]
		}
		return base
	}, [availableRacks, order.rack])
	const showRackControls = canChangeRack

	return (
		<section className="px-4 py-4">
			<OrderAssignmentSectionTitle>Production</OrderAssignmentSectionTitle>
			<div className="mt-3 space-y-4">
				{order.machine ? (
					<div className="flex flex-wrap items-center justify-between gap-2">
						<div className="min-w-0">
							<p className="text-[11px] text-muted-foreground">Machine</p>
							<p className="text-sm font-semibold">{order.machine.title}</p>
							<div className="mt-2">
								<MachineStatusChip status={order.machine.status} />
							</div>
						</div>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={closed || pending !== null}
							onClick={() => void onUnassignMachine()}
						>
							{pending === "machine-unassign" ? <Spinner className="size-4" /> : "Unassign"}
						</Button>
					</div>
				) : order.processedMachines.length > 0 ? (
					<div className="space-y-1.5">
						<p className="text-[11px] text-muted-foreground">Processed on</p>
						<ul className="flex flex-col gap-1">
							{order.processedMachines.map((m) => (
								<li key={m.id} className="text-sm font-semibold">
									{m.title}
								</li>
							))}
						</ul>
					</div>
				) : (
					<p className="text-xs text-muted-foreground">No machine assigned.</p>
				)}

				<div className="space-y-3">
					{order.rack ? (
						<OrderAssignmentRow
							label="Staging rack"
							value={`${order.rack.label} · ${order.rack.location}`}
						/>
					) : (
						<p className="text-xs text-muted-foreground">No staging rack assigned.</p>
					)}

					{showRackControls ? (
						<Field>
							<FieldLabel>Change staging rack</FieldLabel>
							<div className="flex flex-col gap-2 sm:flex-row">
								<Select
									value={rackPick ?? order.rack?.id ?? null}
									onValueChange={(value) => setRackPick(value as Id<"racks">)}
								>
									<SelectTrigger className="h-10 w-full sm:flex-1">
										{(rackPick ?? order.rack) && selectedRack ? (
											<span className="line-clamp-1 flex-1 text-left">
												{selectedRack.label} · {selectedRack.location}
											</span>
										) : rackPick && selectedRack ? (
											<span className="line-clamp-1 flex-1 text-left">
												{selectedRack.label} · {selectedRack.location}
											</span>
										) : order.rack ? (
											<span className="line-clamp-1 flex-1 text-left">
												{order.rack.label} · {order.rack.location}
											</span>
										) : (
											<SelectValue placeholder="Choose rack" />
										)}
									</SelectTrigger>
									<SelectContent>
										{rackOptions.length === 0 ? (
											<p className="px-2 py-2 text-xs text-muted-foreground">
												No racks available
											</p>
										) : (
											rackOptions.map((rack) => (
												<SelectItem key={rack.id} value={rack.id}>
													{rack.label} · {rack.location}
												</SelectItem>
											))
										)}
									</SelectContent>
								</Select>
								<div className="flex shrink-0 gap-2">
									<Button
										type="button"
										disabled={!rackPick || pending !== null}
										onClick={() => void onChangeRack()}
									>
										{pending === "rack-assign" ? <Spinner className="size-4" /> : "Update"}
									</Button>
									{order.rack ? (
										<Button
											type="button"
											variant="outline"
											disabled={pending !== null}
											onClick={() => void onClearRack()}
										>
											Clear
										</Button>
									) : null}
								</div>
							</div>
							<FieldDescription className="mt-1.5">
								Not available while a machine is assigned or after delivery.
							</FieldDescription>
						</Field>
					) : null}
				</div>

				{canAssignMachine ? (
					<Field>
						<FieldLabel>Assign machine</FieldLabel>
						<div className="flex flex-col gap-2 sm:flex-row">
							<Select
								value={machinePick ?? null}
								onValueChange={(value) => setMachinePick(value as Id<"machines">)}
							>
								<SelectTrigger className="h-10 w-full sm:flex-1">
									{machinePick && selectedMachine ? (
										<span className="line-clamp-1 flex-1 text-left">{selectedMachine.title}</span>
									) : (
										<SelectValue placeholder="Idle machine" />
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
							<Button
								type="button"
								className="shrink-0 sm:w-auto"
								disabled={!machinePick || pending !== null}
								onClick={() => void onAssignMachine()}
							>
								{pending === "machine-assign" ? <Spinner className="size-4" /> : "Assign"}
							</Button>
						</div>
						<FieldDescription className="mt-1.5">Idle machines only.</FieldDescription>
					</Field>
				) : null}
			</div>
		</section>
	)
}