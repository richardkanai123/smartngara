"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useMutation, useQuery } from "convex/react"
import { formatDistanceToNowStrict } from "date-fns"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { FleetSheetSingleOrderLink } from "@/components/admin/fleet-sheet-order-links"
import { MachineStatusChip } from "@/components/admin/machine-status-chip"
import { MACHINE_STATUS, type MachineStatus } from "@/components/admin/status"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog"
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import type { FleetMachineRow } from "./types"

export function MachineManageSheet({
	machine,
	open,
	onOpenChange,
	canDelete = false,
}: {
	machine: FleetMachineRow | null
	open: boolean
	onOpenChange: (open: boolean) => void
	canDelete?: boolean
}) {
	const updateMachine = useMutation(api.lib.machines.updateMachine)
	const unassignOrder = useMutation(api.lib.machines.unassignOrderFromMachine)
	const deleteMachine = useMutation(api.lib.machines.deleteMachine)

	const machineOrder = useQuery(
		api.lib.machines.getMachineActiveOrderForAdmin,
		machine && open ? { machineId: machine.id as Id<"machines"> } : "skip",
	)

	const [title, setTitle] = useState("")
	const [description, setDescription] = useState("")
	const [editMode, setEditMode] = useState(false)
	const [pendingAction, setPendingAction] = useState<"save" | "status" | "unassign" | "delete" | null>(null)
	const [deleteOpen, setDeleteOpen] = useState(false)
	const actionLockRef = useRef(false)

	useEffect(() => {
		if (!machine) return
		setTitle(machine.title)
		setDescription(machine.description)
	}, [machine])

	useEffect(() => {
		if (!open) setEditMode(false)
	}, [open])

	const meta = machine ? MACHINE_STATUS[machine.status] : null
	const busy = pendingAction !== null

	const activeOrder = machineOrder?.order ?? null

	const detailsDirty = useMemo(() => {
		if (!machine) return false
		return (
			title.trim() !== machine.title.trim() ||
			description.trim() !== (machine.description ?? "").trim()
		)
	}, [machine, title, description])

	const canSaveDetails = detailsDirty && title.trim().length > 0 && !busy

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
		if (!machine) return
		const nextTitle = title.trim()
		if (!nextTitle) {
			toast.error("Title is required")
			return
		}
		const ok = await runAction("save", () =>
			updateMachine({
				machineId: machine.id as Id<"machines">,
				title: nextTitle,
				description: description.trim(),
			}),
		)
		if (ok) toast.success("Machine updated")
	}

	async function handleSetStatus(status: MachineStatus) {
		if (!machine || machine.status === status) return
		const ok = await runAction("status", () =>
			updateMachine({
				machineId: machine.id as Id<"machines">,
				status,
			}),
		)
		if (ok) toast.success(`Marked as ${MACHINE_STATUS[status].label.toLowerCase()}`)
	}

	async function handleUnassign() {
		if (!machine) return
		const ok = await runAction("unassign", () =>
			unassignOrder({ machineId: machine.id as Id<"machines"> }),
		)
		if (ok) toast.success("Order unassigned")
	}

	async function handleDelete() {
		if (!machine) return
		const ok = await runAction("delete", () =>
			deleteMachine({ machineId: machine.id as Id<"machines"> }),
		)
		if (!ok) return
		setDeleteOpen(false)
		onOpenChange(false)
		toast.success("Machine deleted")
	}

	return (
		<>
			<Sheet open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
				<SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
					{machine && meta ? (
						<>
							<SheetHeader className="gap-1 border-b border-border px-4 py-3.5 pr-12">
								<SheetTitle className="font-mono text-base font-semibold leading-snug">
									{machine.title}
								</SheetTitle>
								{machine.description ? (
									<SheetDescription className="text-[11px] leading-snug text-muted-foreground">
										{machine.description}
									</SheetDescription>
								) : null}
								<MachineStatusChip status={machine.status} size="sm" className="mt-0.5" />
							</SheetHeader>

							<div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
								<FleetSheetSingleOrderLink
									order={activeOrder}
									emptyMessage={
										machineOrder === undefined
											? "Loading order…"
											: "No order is running on this machine."
									}
								/>

								{machine.status === "working" && activeOrder ? (
									<Button
										type="button"
										variant="outline"
										className="h-9 -mt-3"
										disabled={busy}
										onClick={() => void handleUnassign()}
									>
										{pendingAction === "unassign" ? (
											<>
												<Spinner data-icon="inline-start" />
												Unassigning…
											</>
										) : (
											"Unassign order"
										)}
									</Button>
								) : null}

								<div className="flex items-center justify-between gap-3 border-t border-border pt-4">
									<div>
										<p className="text-xs font-medium text-foreground">Edit machine</p>
										<p className="text-[11px] text-muted-foreground">
											Name, description, and availability.
										</p>
									</div>
									<Switch
										checked={editMode}
										disabled={busy}
										onCheckedChange={setEditMode}
										aria-label="Show machine editing options"
									/>
								</div>

								{editMode ? (
									<div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1 motion-safe:duration-300 motion-reduce:animate-none flex flex-col gap-6">
										<dl className="divide-y divide-border border-y border-border text-xs">
											<div className="flex justify-between gap-4 py-3">
												<dt className="text-muted-foreground">Max load</dt>
												<dd className="font-medium tabular-nums">{machine.maxWeight} kg</dd>
											</div>
											<div className="flex justify-between gap-4 py-3">
												<dt className="text-muted-foreground">Updated</dt>
												<dd className="font-medium">
													{machine.updatedAt > 0
														? formatDistanceToNowStrict(machine.updatedAt, {
															addSuffix: true,
														})
														: "Not recorded"}
												</dd>
											</div>
										</dl>

										<FieldGroup>
											<Field>
												<FieldLabel htmlFor="machine-edit-title">Name</FieldLabel>
												<Input
													id="machine-edit-title"
													value={title}
													disabled={busy}
													onChange={(event) => setTitle(event.target.value)}
												/>
											</Field>
											<Field>
												<FieldLabel htmlFor="machine-edit-description">Description</FieldLabel>
												<Textarea
													id="machine-edit-description"
													value={description}
													rows={3}
													className="resize-none"
													disabled={busy}
													onChange={(event) => setDescription(event.target.value)}
												/>
											</Field>
											<Button
												type="button"
												variant="outline"
												className="h-9 w-full"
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

										<div className="flex flex-col gap-2">
											<p className="text-xs font-medium text-foreground">Status</p>
											{machine.status === "working" ? (
												<p className="text-xs text-muted-foreground">
													This machine is running an order. Unassign the order before changing
													status.
												</p>
											) : (
												<div className="flex flex-wrap gap-2">
													{machine.status !== "idle" ? (
														<Button
															type="button"
															variant="outline"
															size="sm"
															disabled={busy}
															onClick={() => void handleSetStatus("idle")}
														>
															Set idle
														</Button>
													) : null}
													{machine.status !== "unavailable" ? (
														<Button
															type="button"
															variant="destructive"
															size="sm"
															disabled={busy}
															onClick={() => void handleSetStatus("unavailable")}
														>
															Mark out of order
														</Button>
													) : null}
												</div>
											)}
											<FieldDescription>
												Working status is set automatically when an order is assigned.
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
										disabled={busy || Boolean(machine.currentOrderId)}
										onClick={() => setDeleteOpen(true)}
									>
										Delete machine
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
						<DialogTitle>Delete machine</DialogTitle>
						<DialogDescription>
							Delete{" "}
							<span className="font-medium text-foreground">{machine?.title}</span>? This cannot be undone.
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