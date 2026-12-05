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
import { Spinner } from "@/components/ui/spinner"

import { OrderAssignmentSectionTitle } from "./order-assignment-primitives"
import type { OrderDetailAssignmentsViewModel } from "./use-order-detail-assignments"

type OrderDetailNextStepProps = Pick<
	OrderDetailAssignmentsViewModel,
	| "nextAction"
	| "closed"
	| "pending"
	| "rackPick"
	| "setRackPick"
	| "deliveryCourierPick"
	| "setDeliveryCourierPick"
	| "availableRacks"
	| "selectedRack"
	| "couriers"
	| "selectedDeliveryCourier"
	| "runNextAction"
	| "isNextActionSpinner"
>

export function OrderDetailNextStep({
	nextAction,
	closed,
	pending,
	rackPick,
	setRackPick,
	deliveryCourierPick,
	setDeliveryCourierPick,
	availableRacks,
	selectedRack,
	couriers,
	selectedDeliveryCourier,
	runNextAction,
	isNextActionSpinner,
}: OrderDetailNextStepProps) {
	if (nextAction) {
		return (
			<div className="border-b border-border px-4 py-4">
				<OrderAssignmentSectionTitle>Next step</OrderAssignmentSectionTitle>
				<p className="mt-2 max-w-prose text-xs leading-relaxed text-muted-foreground">
					{nextAction.hint}
				</p>
				{nextAction.kind === "stage-rack" ? (
					<div className="mt-3 flex flex-col gap-2 sm:flex-row">
						<Select
							value={rackPick ?? null}
							onValueChange={(value) => setRackPick(value as Id<"racks">)}
						>
							<SelectTrigger className="h-10 w-full sm:flex-1">
								{rackPick && selectedRack ? (
									<span className="line-clamp-1 flex-1 text-left">
										{selectedRack.label} · {selectedRack.location}
									</span>
								) : (
									<SelectValue placeholder="Staging rack" />
								)}
							</SelectTrigger>
							<SelectContent>
								{(availableRacks ?? []).length === 0 ? (
									<p className="px-2 py-2 text-xs text-muted-foreground">No racks available</p>
								) : (
									availableRacks?.map((rack) => (
										<SelectItem key={rack.id} value={rack.id}>
											{rack.label} · {rack.location}
										</SelectItem>
									))
								)}
							</SelectContent>
						</Select>
						<Button
							type="button"
							className="shrink-0"
							disabled={!rackPick || pending !== null}
							onClick={() => void runNextAction()}
						>
							{pending === "rack-assign" ? <Spinner className="size-4" /> : nextAction.label}
						</Button>
					</div>
				) : nextAction.kind === "assign-delivery" ? (
					<div className="mt-3 flex flex-col gap-2 sm:flex-row">
						<Select
							value={deliveryCourierPick ?? null}
							onValueChange={(value) => setDeliveryCourierPick(value as Id<"couriers">)}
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
							className="shrink-0"
							disabled={!deliveryCourierPick || pending !== null}
							onClick={() => void runNextAction()}
						>
							{pending === "delivery" ? <Spinner className="size-4" /> : nextAction.label}
						</Button>
					</div>
				) : nextAction.kind === "issue-invoice" ? (
					<p className="mt-3 text-xs leading-relaxed text-muted-foreground">
						Billing is on this page — issue the invoice to unlock ready and dispatch steps.
					</p>
				) : (
					<Button
						type="button"
						className="mt-3 w-full sm:w-auto"
						disabled={pending !== null || nextAction.disabled === true}
						onClick={() => void runNextAction()}
					>
						{isNextActionSpinner(nextAction) ? <Spinner className="size-4" /> : nextAction.label}
					</Button>
				)}
			</div>
		)
	}

	if (closed) {
		return (
			<div className="border-b border-border px-4 py-4">
				<p className="text-xs text-muted-foreground">No further actions for this order.</p>
			</div>
		)
	}

	return null
}