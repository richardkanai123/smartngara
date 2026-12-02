"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useMutation, useQuery } from "convex/react"
import { formatDistanceToNowStrict } from "date-fns"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { FleetSheetOrderLinks } from "@/components/admin/fleet-sheet-order-links"
import { RackStatusChip } from "@/components/admin/rack-status-chip"
import {
	RACK_SIZE_LABEL,
	RACK_STATUS,
	type RackSize,
} from "@/components/admin/status"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"

import type { FleetRackRow } from "./types"

export function RackManageSheet({
	rack,
	open,
	onOpenChange,
	canDelete = false,
}: {
	rack: FleetRackRow | null
	open: boolean
	onOpenChange: (open: boolean) => void
	canDelete?: boolean
}) {
	const updateRack = useMutation(api.lib.racks.updateRack)
	const updateRackStatus = useMutation(api.lib.racks.updateRackStatus)
	const updateRackReservation = useMutation(api.lib.racks.updateRackReservation)
	const deleteRack = useMutation(api.lib.racks.deleteRack)

	const rackOrders = useQuery(
		api.lib.racks.listOrdersOnRackForAdmin,
		rack && open ? { rackId: rack.id as Id<"racks"> } : "skip",
	)

	const [label, setLabel] = useState("")
	const [location, setLocation] = useState("")
	const [size, setSize] = useState<RackSize>("medium")
	const [maxOrders, setMaxOrders] = useState("")
	const [editMode, setEditMode] = useState(false)
	const [pendingAction, setPendingAction] = useState<
		"save" | "status" | "reserve" | "delete" | null
	>(null)
	const [deleteOpen, setDeleteOpen] = useState(false)
	const actionLockRef = useRef(false)

	useEffect(() => {
		if (!rack) return
		setLabel(rack.label)
		setLocation(rack.location)
		setSize(rack.size)
		setMaxOrders(String(rack.maxOrders))
	}, [rack])

	useEffect(() => {
		if (!open) setEditMode(false)
	}, [open])

	const busy = pendingAction !== null
	const offline = rack?.status === "maintenance" || rack?.status === "out-of-order"
	const activeOrderCount = rackOrders?.activeOrderCount ?? rack?.activeOrderCount ?? 0
	const hasActiveOrders = activeOrderCount > 0

	const detailsDirty = useMemo(() => {
		if (!rack) return false
		const nextMax = Number(maxOrders)
		return (
			label.trim() !== rack.label.trim() ||
			location.trim() !== rack.location.trim() ||
			size !== rack.size ||
			(Number.isFinite(nextMax) && nextMax !== rack.maxOrders)
		)
	}, [rack, label, location, size, maxOrders])

	const maxOrdersValid = useMemo(() => {
		const value = Number(maxOrders.trim())
		return Number.isFinite(value) && value >= 1 && Number.isInteger(value)
	}, [maxOrders])

	const canSaveDetails = detailsDirty && label.trim().length > 0 && location.trim().length > 0 && maxOrdersValid && !busy

	const capacityLabel =
		rackOrders != null
			? `${rackOrders.activeOrderCount} / ${rackOrders.maxOrders}`
			: rack
				? `${rack.activeOrderCount} / ${rack.maxOrders}`
				: undefined

	async function runAction<T>(
		kind: NonNullable<typeof pendingAction>,
		work: () => Promise<T>,
	): Promise<boolean> {
		if (actionLockRef.current) return false
		actionLockRef.current = true
		setPendingAction(kind)
		try {
			await work()
			return true
		} catch (error) {
			const message = error instanceof Error ? error.message : "Something went wrong"
			toast.error(message)
			return false
		} finally {
			actionLockRef.current = false
			setPendingAction(null)
		}
	}

	async function handleSaveDetails() {
		if (!rack) return
		const nextLabel = label.trim()
		const nextLocation = location.trim()
		if (!nextLabel || !nextLocation) {
			toast.error("Label and location are required")
			return
		}
		const ok = await runAction("save", () =>
			updateRack({
				rackId: rack.id as Id<"racks">,
				label: nextLabel,
				location: nextLocation,
				size,
				maxOrders: Number(maxOrders.trim()),
			}),
		)
		if (ok) toast.success("Rack updated")
	}

	async function handleSetOffline(status: "maintenance" | "out-of-order") {
		if (!rack || rack.status === status) return
		const ok = await runAction("status", () =>
			updateRackStatus({
				rackId: rack.id as Id<"racks">,
				status,
			}),
		)
		if (ok) toast.success(`Marked as ${RACK_STATUS[status].label.toLowerCase()}`)
	}

	async function handleReturnToService() {
		if (!rack) return
		const ok = await runAction("status", () =>
			updateRackStatus({
				rackId: rack.id as Id<"racks">,
				status: "available",
			}),
		)
		if (ok) toast.success("Rack is back in service")
	}

	async function handleReservationChange(next: boolean) {
		if (!rack || rack.isReserved === next) return
		const ok = await runAction("reserve", () =>
			updateRackReservation({
				rackId: rack.id as Id<"racks">,
				isReserved: next,
			}),
		)
		if (ok) toast.success(next ? "Rack reserved" : "Reservation cleared")
	}

	async function handleDelete() {
		if (!rack) return
		const ok = await runAction("delete", () =>
			deleteRack({ rackId: rack.id as Id<"racks"> }),
		)
		if (!ok) return
		setDeleteOpen(false)
		onOpenChange(false)
		toast.success("Rack deleted")
	}

	return (
		<>
			<Sheet open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
				<SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
					{rack ? (
						<>
							<SheetHeader className="gap-1 border-b border-border px-4 py-3.5 pr-12">
								<SheetTitle className="font-mono text-base font-semibold leading-snug">
									{rack.label}
								</SheetTitle>
								<p className="text-[11px] leading-snug text-muted-foreground">{rack.location}</p>
								<RackStatusChip status={rack.status} size="sm" className="mt-0.5" />
							</SheetHeader>

							<div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
								<FleetSheetOrderLinks
									orders={rackOrders?.orders ?? []}
									capacityLabel={capacityLabel}
									emptyMessage={
										rackOrders === undefined
											? "Loading orders…"
											: "No active orders staged on this rack."
									}
								/>

								<div className="flex items-center justify-between gap-3 border-t border-border pt-4">
									<div>
										<p className="text-xs font-medium text-foreground">Edit rack</p>
										<p className="text-[11px] text-muted-foreground">
											Label, capacity, reservation, and maintenance.
										</p>
									</div>
									<Switch
										checked={editMode}
										disabled={busy}
										onCheckedChange={setEditMode}
										aria-label="Show rack editing options"
									/>
								</div>

								{editMode ? (
									<div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-300 motion-reduce:animate-none flex flex-col gap-6">
										<dl className="divide-y divide-border border-y border-border text-xs">
											<div className="flex justify-between gap-4 py-3">
												<dt className="text-muted-foreground">Size</dt>
												<dd className="font-medium">{RACK_SIZE_LABEL[rack.size]}</dd>
											</div>
											<div className="flex justify-between gap-4 py-3">
												<dt className="text-muted-foreground">Reservation</dt>
												<dd className="font-medium">{rack.isReserved ? "Reserved" : "Open"}</dd>
											</div>
											<div className="flex justify-between gap-4 py-3">
												<dt className="text-muted-foreground">Updated</dt>
												<dd className="font-medium">
													{rack.updatedAt > 0
														? formatDistanceToNowStrict(rack.updatedAt, { addSuffix: true })
														: "Not recorded"}
												</dd>
											</div>
										</dl>

										<FieldGroup>
											<Field>
												<FieldLabel htmlFor="rack-edit-label">Label</FieldLabel>
												<Input
													id="rack-edit-label"
													value={label}
													disabled={busy}
													onChange={(event) => setLabel(event.target.value)}
												/>
											</Field>
											<Field>
												<FieldLabel htmlFor="rack-edit-location">Location</FieldLabel>
												<Input
													id="rack-edit-location"
													value={location}
													disabled={busy}
													onChange={(event) => setLocation(event.target.value)}
												/>
											</Field>
											<Field>
												<FieldLabel htmlFor="rack-edit-size">Size</FieldLabel>
												<Select
													value={size}
													disabled={busy}
													onValueChange={(value) => setSize(value as RackSize)}
												>
													<SelectTrigger id="rack-edit-size" className="h-10 w-full">
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														{(Object.keys(RACK_SIZE_LABEL) as RackSize[]).map((option) => (
															<SelectItem key={option} value={option}>
																{RACK_SIZE_LABEL[option]}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											</Field>
											<Field>
												<FieldLabel htmlFor="rack-edit-capacity">Capacity</FieldLabel>
												<InputGroup>
													<InputGroupInput
														id="rack-edit-capacity"
														inputMode="numeric"
														value={maxOrders}
														disabled={busy}
														onChange={(event) => setMaxOrders(event.target.value)}
													/>
													<InputGroupAddon align="inline-end">
														<InputGroupText>orders</InputGroupText>
													</InputGroupAddon>
												</InputGroup>
											</Field>
											<Button
												type="button"
												variant="outline"
												className="h-9 w-full transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100"
												disabled={!canSaveDetails}
												onClick={() => void handleSaveDetails()}
											>
												{pendingAction === "save" ? (
													<>
														<Spinner data-icon="inline-start" />
														Saving…
													</>
												) : (
													"Save details"
												)}
											</Button>
										</FieldGroup>

										<div className="flex flex-col gap-3">
											<div className="flex items-center justify-between gap-3">
												<div>
													<p className="text-xs font-medium text-foreground">Reserved</p>
													<p className="text-[11px] text-muted-foreground">
														Blocks new assignments until cleared.
													</p>
												</div>
												<Switch
													checked={rack.isReserved}
													disabled={busy || hasActiveOrders}
													onCheckedChange={(checked) => void handleReservationChange(checked)}
												/>
											</div>
											{hasActiveOrders ? (
												<FieldDescription>
													Clear active orders before reserving this rack.
												</FieldDescription>
											) : null}
										</div>

										<div className="flex flex-col gap-2">
											<p className="text-xs font-medium text-foreground">Operations</p>
											{offline ? (
												<Button
													type="button"
													variant="outline"
													className="h-9 transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100"
													disabled={busy}
													onClick={() => void handleReturnToService()}
												>
													{pendingAction === "status" ? (
														<>
															<Spinner data-icon="inline-start" />
															Updating…
														</>
													) : (
														"Return to service"
													)}
												</Button>
											) : (
												<div className="flex flex-wrap gap-2">
													{rack.status !== "maintenance" ? (
														<Button
															type="button"
															variant="outline"
															size="sm"
															disabled={busy || hasActiveOrders}
															onClick={() => void handleSetOffline("maintenance")}
														>
															Maintenance
														</Button>
													) : null}
													{rack.status !== "out-of-order" ? (
														<Button
															type="button"
															variant="destructive"
															size="sm"
															disabled={busy || hasActiveOrders}
															onClick={() => void handleSetOffline("out-of-order")}
														>
															Out of order
														</Button>
													) : null}
												</div>
											)}
											<FieldDescription>
												Available, occupied, and full follow active order count automatically.
											</FieldDescription>
										</div>
									</div>
								) : null}
							</div>

							{canDelete && editMode ? (
								<SheetFooter className="border-t border-border p-5">
									<Button
										type="button"
										variant="destructive"
										className="h-9 w-full"
										disabled={busy || hasActiveOrders}
										onClick={() => setDeleteOpen(true)}
									>
										Delete rack
									</Button>
								</SheetFooter>
							) : null}
						</>
					) : null}
				</SheetContent>
			</Sheet>

			<Dialog open={canDelete && deleteOpen} onOpenChange={(next) => !busy && setDeleteOpen(next)}>
				<DialogContent showCloseButton={!busy}>
					<DialogHeader>
						<DialogTitle>Delete rack</DialogTitle>
						<DialogDescription>
							Delete{" "}
							<span className="font-medium text-foreground">{rack?.label}</span>? This cannot be undone.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button type="button" variant="outline" disabled={busy} onClick={() => setDeleteOpen(false)}>
							Cancel
						</Button>
						<Button type="button" variant="destructive" disabled={busy} onClick={() => void handleDelete()}>
							{pendingAction === "delete" ? (
								<>
									<Spinner data-icon="inline-start" />
									Deleting…
								</>
							) : (
								"Delete"
							)}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	)
}