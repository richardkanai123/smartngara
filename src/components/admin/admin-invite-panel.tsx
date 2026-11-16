"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { zodResolver } from "@hookform/resolvers/zod"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { format } from "date-fns"
import Link from "next/link"
import { useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"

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
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card"
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
import { InviteStatusChip } from "@/components/admin/invite-status-chip"

const inviteFormSchema = z.object({
	email: z.email("Enter a valid email address"),
	role: z.enum(["client", "courier", "staff"]),
})

const inputClassName =
	"h-11 border-transparent bg-muted px-3 text-sm text-foreground md:text-sm dark:bg-muted"

type InviteRole = "client" | "courier" | "staff"

const roleLabels: Record<InviteRole, string> = {
	client: "Client",
	courier: "Courier",
	staff: "Staff",
}

type AdminInvitePanelProps = {
	/** Lock invites to one role and filter the table to that role. */
	roleFilter?: InviteRole
}

export function AdminInvitePanel({ roleFilter }: AdminInvitePanelProps = {}) {
	const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
	const createInvite = useMutation(api.lib.invites.createInvite)
	const revokeInvite = useMutation(api.lib.invites.revokeInvite)
	const deleteInvite = useMutation(api.lib.invites.deleteInvite)

	const [inviteToDelete, setInviteToDelete] = useState<{
		_id: Id<"invites">
		email: string
	} | null>(null)
	const [isDeletingInvite, setIsDeletingInvite] = useState(false)

	const form = useForm<z.infer<typeof inviteFormSchema>>({
		resolver: zodResolver(inviteFormSchema),
		defaultValues: {
			email: "",
			role: roleFilter ?? "client",
		},
		mode: "onChange",
	})

	const watchedEmail = form.watch("email")
	const emailIsValid = inviteFormSchema.shape.email.safeParse(watchedEmail).success
	const isAdminSession = isAuthenticated

	const myRole = useQuery(
		api.lib.userRoles.getMyRole,
		isAdminSession ? {} : "skip",
	)
	const invites = useQuery(
		api.lib.invites.listInvites,
		isAdminSession && myRole === "admin" ? {} : "skip",
	)
	const inviteEligibility = useQuery(
		api.lib.invites.getInviteEligibilityForEmail,
		isAdminSession && myRole === "admin" && emailIsValid
			? { email: watchedEmail.trim() }
			: "skip",
	)

	const inviteBlocked =
		inviteEligibility !== undefined &&
		inviteEligibility !== null &&
		!inviteEligibility.canInvite

	if (isAuthLoading || (isAdminSession && myRole === undefined)) {
		return (
			<div className="px-4 py-10 text-sm text-muted-foreground">Loading…</div>
		)
	}

	if (!isAuthenticated) {
		return (
			<div className="mx-auto max-w-lg px-4 py-10 text-center">
				<p className="text-sm text-muted-foreground">
					Sign in with an admin account to invite users.
				</p>
				<Link
					href="/login"
					className="mt-4 inline-block text-sm text-primary underline-offset-4 hover:underline"
				>
					Sign in
				</Link>
			</div>
		)
	}

	if (myRole !== "admin") {
		return (
			<div className="mx-auto max-w-lg px-4 py-10 text-center">
				<p className="text-sm text-muted-foreground">
					You need an admin account to invite users.
				</p>
				<Link href="/" className="mt-4 inline-block text-sm text-primary underline-offset-4 hover:underline">
					Back home
				</Link>
			</div>
		)
	}

	if (invites == null) {
		return (
			<div className="px-4 py-10 text-sm text-muted-foreground">Loading…</div>
		)
	}

	const visibleInvites = roleFilter
		? invites.filter((invite) => invite.role === roleFilter)
		: invites

	const heading = roleFilter ? `Invite ${roleLabels[roleFilter].toLowerCase()}` : "Invite users"
	const subheading = roleFilter
		? `Send a registration link for a new ${roleLabels[roleFilter].toLowerCase()} member. Links expire after 7 days.`
		: "Send a registration link with a preset role. Links expire after 7 days."

	async function onSubmit(data: z.infer<typeof inviteFormSchema>) {
		if (inviteEligibility && !inviteEligibility.canInvite) {
			toast.error(
				inviteEligibility.message ??
				"An invitation already exists for this email.",
			)
			return
		}

		try {
			const result = await createInvite({
				email: data.email,
				role: roleFilter ?? data.role,
			})
			toast.success(`Invitation created for ${result.email}`)
			form.reset({ email: "", role: data.role })
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Could not create invitation"
			toast.error(message)
		}
	}

	async function handleRevoke(inviteId: Id<"invites">) {
		try {
			await revokeInvite({ inviteId })
			toast.success("Invitation revoked")
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Could not revoke invitation"
			toast.error(message)
		}
	}

	async function confirmDeleteInvite() {
		if (!inviteToDelete) return

		setIsDeletingInvite(true)
		try {
			await deleteInvite({ inviteId: inviteToDelete._id })
			toast.success("Invitation deleted")
			setInviteToDelete(null)
		} catch (error) {
			const message =
				error instanceof Error ? error.message : "Could not delete invitation"
			toast.error(message)
		} finally {
			setIsDeletingInvite(false)
		}
	}

	return (
		<div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
			<div>
				<h2 className="font-heading text-2xl tracking-tight text-foreground">{heading}</h2>
				<p className="mt-2 text-sm text-muted-foreground">{subheading}</p>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>New invitation</CardTitle>
					<CardDescription>
						The invitee registers at the link with the email you specify.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form
						id="admin-invite-form"
						onSubmit={form.handleSubmit(onSubmit)}
						className="w-full"
					>
						<FieldGroup>
							<Controller
								name="email"
								control={form.control}
								render={({ field, fieldState }) => (
									<Field data-invalid={fieldState.invalid}>
										<FieldLabel htmlFor="admin-invite-email">Email</FieldLabel>
										<Input
											{...field}
											id="admin-invite-email"
											type="email"
											autoComplete="email"
											placeholder="name@example.com"
											className={inputClassName}
											aria-invalid={fieldState.invalid}
										/>
										{fieldState.invalid && (
											<FieldError errors={[fieldState.error]} />
										)}
									</Field>
								)}
							/>

							{roleFilter ? (
								<Field>
									<FieldLabel>Role</FieldLabel>
									<p className="text-xs font-medium text-foreground">{roleLabels[roleFilter]}</p>
									<FieldDescription>
										This invite is for {roleLabels[roleFilter].toLowerCase()} accounts only.
									</FieldDescription>
								</Field>
							) : (
								<Controller
									name="role"
									control={form.control}
									render={({ field, fieldState }) => (
										<Field data-invalid={fieldState.invalid}>
											<FieldLabel>Role</FieldLabel>
											<Select value={field.value} onValueChange={field.onChange}>
												<SelectTrigger className={inputClassName}>
													<SelectValue placeholder="Select role" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="client">Client</SelectItem>
													<SelectItem value="courier">Courier</SelectItem>
													<SelectItem value="staff">Staff</SelectItem>
												</SelectContent>
											</Select>
											<FieldDescription>
												Admin accounts cannot be created via invite.
											</FieldDescription>
											{fieldState.invalid && (
												<FieldError errors={[fieldState.error]} />
											)}
										</Field>
									)}
								/>
							)}
						</FieldGroup>
					</form>

					<div className="mt-6 flex flex-col gap-3 sm:flex-row">
						<Button
							type="submit"
							form="admin-invite-form"
							disabled={
								form.formState.isSubmitting ||
								!form.formState.isValid ||
								inviteBlocked
							}
							className="h-11 sm:flex-1"
						>
							{form.formState.isSubmitting ? "Sending…" : "Create invitation"}
						</Button>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Recent invitations</CardTitle>
					<CardDescription>Up to 100 most recent invites.</CardDescription>
				</CardHeader>
				<CardContent>
					{visibleInvites.length === 0 ? (
						<p className="text-sm text-muted-foreground">No invitations yet.</p>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Email</TableHead>
									<TableHead>Role</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Expires</TableHead>
									<TableHead className="text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{visibleInvites.map((invite) => (
									<TableRow key={invite._id}>
										<TableCell className="font-medium">{invite.email}</TableCell>
										<TableCell>{roleLabels[invite.role]}</TableCell>
										<TableCell>
											<InviteStatusChip status={invite.status} />
										</TableCell>
										<TableCell>
											{format(invite.expiresAt, "MMM d, yyyy")}
										</TableCell>
										<TableCell className="text-right">
											<div className="flex justify-end gap-1">
												{invite.status === "pending" &&
													Date.now() <= invite.expiresAt && (
														<Button
															type="button"
															variant="ghost"
															size="sm"
															onClick={() => handleRevoke(invite._id)}
														>
															Revoke
														</Button>
													)}
												{invite.status !== "accepted" && (
													<Button
														type="button"
														variant="destructive"
														size="sm"
														onClick={() =>
															setInviteToDelete({
																_id: invite._id,
																email: invite.email,
															})
														}
													>
														Delete
													</Button>
												)}
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog
				open={inviteToDelete !== null}
				onOpenChange={(open) => {
					if (!open && !isDeletingInvite) {
						setInviteToDelete(null)
					}
				}}
			>
				<DialogContent showCloseButton={!isDeletingInvite}>
					<DialogHeader>
						<DialogTitle>Delete invitation</DialogTitle>
						<DialogDescription>
							Delete the invitation for{" "}
							<span className="font-medium text-foreground">
								{inviteToDelete?.email}
							</span>
							? This cannot be undone.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							disabled={isDeletingInvite}
							onClick={() => setInviteToDelete(null)}
						>
							Cancel
						</Button>
						<Button
							type="button"
							variant="destructive"
							disabled={isDeletingInvite}
							onClick={() => void confirmDeleteInvite()}
						>
							{isDeletingInvite ? "Deleting…" : "Delete"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	)
}
