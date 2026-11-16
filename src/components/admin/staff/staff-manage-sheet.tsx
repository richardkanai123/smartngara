"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useMutation } from "convex/react"
import { formatDistanceToNowStrict } from "date-fns"
import { useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { StaffStatusChip } from "@/components/admin/staff-status-chip"
import { STAFF_STATUS, type StaffStatus } from "@/components/admin/status"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"

import type { StaffRosterMember } from "./types"

type AdminSettableStatus = Exclude<StaffStatus, "on-duty">

const STATUS_ACTIONS: {
	status: AdminSettableStatus
	label: string
	variant?: "destructive" | "outline"
	description: string
}[] = [
		{
			status: "off-duty",
			label: "Mark off duty",
			variant: "outline",
			description: "Back on roster. They can clock in when ready.",
		},
		{
			status: "on-rest",
			label: "Mark on rest",
			variant: "outline",
			description: "Leave or rest. Clock-in stays blocked.",
		},
		{
			status: "suspended",
			label: "Suspend account",
			variant: "destructive",
			description: "Login only. Open shifts close automatically.",
		},
	]

export function StaffManageSheet({
	member,
	open,
	onOpenChange,
}: {
	member: StaffRosterMember | null
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	const updateProfile = useMutation(api.lib.staff.updateStaffProfile)
	const updateStatus = useMutation(api.lib.staff.updateStaffStatus)

	const [name, setName] = useState("")
	const [email, setEmail] = useState("")
	const [phone, setPhone] = useState("")
	const [idNumber, setIdNumber] = useState("")
	const [pendingAction, setPendingAction] = useState<"save" | AdminSettableStatus | null>(null)
	const actionLockRef = useRef(false)

	useEffect(() => {
		if (!member) return
		setName(member.name)
		setEmail(member.email)
		setPhone(member.phone)
		setIdNumber(member.idNumber ?? "")
	}, [member])

	const busy = pendingAction !== null

	const detailsDirty = useMemo(() => {
		if (!member) return false
		return (
			name.trim() !== member.name.trim() ||
			email.trim().toLowerCase() !== member.email.trim().toLowerCase() ||
			phone.trim() !== member.phone.trim() ||
			idNumber.trim() !== (member.idNumber ?? "").trim()
		)
	}, [member, name, email, phone, idNumber])

	const canSaveDetails =
		detailsDirty &&
		name.trim().length > 0 &&
		email.trim().length > 0 &&
		phone.trim().length > 0 &&
		!busy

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
		if (!member) return
		const ok = await runAction("save", () =>
			updateProfile({
				staffId: member.id as Id<"staff">,
				name: name.trim(),
				email: email.trim(),
				phone: phone.trim(),
				idNumber: idNumber.trim(),
			}),
		)
		if (ok) toast.success("Profile updated")
	}

	async function handleStatusChange(status: AdminSettableStatus) {
		if (!member || member.status === status) return
		const ok = await runAction(status, () =>
			updateStatus({
				staffId: member.id as Id<"staff">,
				status,
			}),
		)
		if (!ok) return
		toast.success(`Status set to ${STAFF_STATUS[status].label.toLowerCase()}`)
	}

	return (
		<Sheet open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
			<SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
				{member ? (
					<>
						<SheetHeader className="gap-1 border-b border-border px-4 py-3.5 pr-12">
							<SheetTitle className="font-mono text-base font-semibold leading-snug">
								{member.name}
							</SheetTitle>
							<p className="text-[11px] leading-snug text-muted-foreground">{member.email}</p>
							<StaffStatusChip status={member.status} size="sm" className="mt-0.5" />
						</SheetHeader>

						<div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
							<dl className="divide-y divide-border border-y border-border text-xs">
								<div className="flex justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Onboarding</dt>
									<dd className="font-medium">
										{member.onboardingComplete ? "Complete" : "Pending"}
									</dd>
								</div>
								<div className="flex justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Open shift</dt>
									<dd className="font-medium">
										{member.openShift
											? `Started ${formatDistanceToNowStrict(member.openShift.startedAt, { addSuffix: true })}`
											: "None"}
									</dd>
								</div>
								<div className="flex justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Profile updated</dt>
									<dd className="font-medium">
										{member.updatedAt > 0
											? formatDistanceToNowStrict(member.updatedAt, { addSuffix: true })
											: "Not recorded"}
									</dd>
								</div>
							</dl>

							<FieldGroup>
								<Field>
									<FieldLabel htmlFor="staff-edit-name">Name</FieldLabel>
									<Input
										id="staff-edit-name"
										value={name}
										disabled={busy}
										onChange={(event) => setName(event.target.value)}
									/>
								</Field>
								<Field>
									<FieldLabel htmlFor="staff-edit-email">Email</FieldLabel>
									<Input
										id="staff-edit-email"
										type="email"
										value={email}
										disabled={busy}
										onChange={(event) => setEmail(event.target.value)}
									/>
								</Field>
								<Field>
									<FieldLabel htmlFor="staff-edit-phone">Phone</FieldLabel>
									<Input
										id="staff-edit-phone"
										inputMode="tel"
										value={phone}
										disabled={busy}
										onChange={(event) => setPhone(event.target.value)}
									/>
								</Field>
								<Field>
									<FieldLabel htmlFor="staff-edit-id">ID number</FieldLabel>
									<Input
										id="staff-edit-id"
										value={idNumber}
										disabled={busy}
										onChange={(event) => setIdNumber(event.target.value)}
									/>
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
								<div>
									<p className="text-xs font-medium text-foreground">Account status</p>
									<FieldDescription>
										On duty is set when staff clock in. Admins can set the statuses below.
									</FieldDescription>
								</div>
								<ul className="flex flex-col gap-2">
									{STATUS_ACTIONS.map((action) => {
										const isCurrent = member.status === action.status
										const isPending = pendingAction === action.status
										return (
											<li key={action.status}>
												<Button
													type="button"
													variant={action.variant ?? "outline"}
													size="sm"
													className="h-auto min-h-9 w-full justify-start px-3 py-2 text-left transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100"
													disabled={busy || isCurrent}
													onClick={() => void handleStatusChange(action.status)}
												>
													<span className="flex w-full flex-col gap-0.5">
														<span className="text-xs font-medium">
															{isPending ? (
																<span className="inline-flex items-center gap-2">
																	<Spinner data-icon="inline-start" />
																	Updating…
																</span>
															) : (
																action.label
															)}
														</span>
														<span className="text-[10px] font-normal text-muted-foreground">
															{action.description}
														</span>
													</span>
												</Button>
											</li>
										)
									})}
								</ul>
							</div>
						</div>
					</>
				) : null}
			</SheetContent>
		</Sheet>
	)
}