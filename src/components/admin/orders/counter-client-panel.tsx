"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { MagnifyingGlass, UserCircle, UserPlus } from "@phosphor-icons/react"
import { useMutation, useQuery } from "convex/react"
import { useEffect, useId, useRef, useState } from "react"
import { toast } from "sonner"

import { Panel } from "@/components/admin/dashboard/panel"
import { Button } from "@/components/ui/button"
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import type { SelectedCounterClient } from "./types"

type WalkInDraft = {
	name: string
	phone: string
	email: string
	pickupPoint: string
	deliveryAddress: string
}

type WalkInErrors = Partial<Record<keyof WalkInDraft, string>>

const EMPTY_WALK_IN: WalkInDraft = {
	name: "",
	phone: "",
	email: "",
	pickupPoint: "",
	deliveryAddress: "",
}

function validateWalkIn(draft: WalkInDraft): WalkInErrors {
	const errors: WalkInErrors = {}
	if (draft.name.trim().length === 0) {
		errors.name = "Name is required."
	}
	return errors
}

type CounterClientPanelProps = {
	selected: SelectedCounterClient | null
	onSelect: (client: SelectedCounterClient) => void
	onClear: () => void
}

export function CounterClientPanel({ selected, onSelect, onClear }: CounterClientPanelProps) {
	const searchId = useId()
	const nameId = useId()
	const phoneId = useId()
	const emailId = useId()
	const pickupId = useId()
	const deliveryAddressId = useId()

	const [search, setSearch] = useState("")
	const [debouncedSearch, setDebouncedSearch] = useState("")
	const [showWalkIn, setShowWalkIn] = useState(false)
	const [walkInDraft, setWalkInDraft] = useState<WalkInDraft>(EMPTY_WALK_IN)
	const [walkInErrors, setWalkInErrors] = useState<WalkInErrors>({})
	const [isSavingWalkIn, setIsSavingWalkIn] = useState(false)
	const walkInLockRef = useRef(false)

	const upsertWalkIn = useMutation(api.lib.clients.upsertWalkInClient)

	useEffect(() => {
		const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 280)
		return () => window.clearTimeout(timer)
	}, [search])

	const searchEnabled = debouncedSearch.length >= 2
	const searchResults = useQuery(
		api.lib.clients.searchClientsForCounter,
		searchEnabled ? { search: debouncedSearch } : "skip",
	)

	function updateWalkInField(key: keyof WalkInDraft, value: string) {
		setWalkInDraft((current) => ({ ...current, [key]: value }))
		setWalkInErrors((current) => {
			if (current[key] === undefined) return current
			const next = { ...current }
			delete next[key]
			return next
		})
	}

	function pickClient(client: {
		id: Id<"clients">
		name: string
		phone: string | null
		email: string | null
		isWalkIn: boolean
		hasAccount: boolean
	}) {
		onSelect({
			id: client.id,
			name: client.name,
			phone: client.phone,
			email: client.email,
			isWalkIn: client.isWalkIn,
			hasAccount: client.hasAccount,
		})
		setShowWalkIn(false)
		setWalkInDraft(EMPTY_WALK_IN)
		setWalkInErrors({})
	}

	async function handleSaveWalkIn(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isSavingWalkIn || walkInLockRef.current) return

		const nextErrors = validateWalkIn(walkInDraft)
		if (Object.keys(nextErrors).length > 0) {
			setWalkInErrors(nextErrors)
			return
		}

		walkInLockRef.current = true
		setIsSavingWalkIn(true)
		try {
			const result = await upsertWalkIn({
				name: walkInDraft.name.trim(),
				phone: walkInDraft.phone.trim() || undefined,
				email: walkInDraft.email.trim() || undefined,
				pickupPoint: walkInDraft.pickupPoint.trim() || undefined,
				deliveryAddress: walkInDraft.deliveryAddress.trim() || undefined,
			})
			pickClient(result.client)
			toast.success(result.created ? "Walk-in client registered" : "Client updated")
		} catch (error) {
			const message = error instanceof Error ? error.message : "Could not save client"
			if (message.toLowerCase().includes("name")) {
				setWalkInErrors({ name: message })
			} else {
				toast.error(message)
			}
		} finally {
			walkInLockRef.current = false
			setIsSavingWalkIn(false)
		}
	}

	return (
		<Panel title="Customer" meta={selected ? "Ready for order" : undefined}>
			<div className="flex flex-col gap-4 px-4 pb-4">
				{selected ? (
					<div className="border border-border bg-muted/30 px-3 py-3">
						<div className="flex items-start justify-between gap-3">
							<div className="min-w-0">
								<p className="truncate text-sm font-semibold">{selected.name}</p>
								<p className="mt-0.5 text-[11px] text-muted-foreground">
									{selected.phone ?? "No phone"}
									{selected.email ? ` · ${selected.email}` : ""}
								</p>
								<p className="mt-1.5 text-[11px] font-medium text-foreground">
									{selected.hasAccount ? "App account" : selected.isWalkIn ? "Walk-in" : "Client"}
								</p>
							</div>
							<Button type="button" variant="ghost" size="sm" onClick={onClear}>
								Change
							</Button>
						</div>
					</div>
				) : (
					<>
						<Field>
							<FieldLabel htmlFor={searchId}>Find existing</FieldLabel>
							<div className="relative">
								<MagnifyingGlass
									className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
									aria-hidden
								/>
								<Input
									id={searchId}
									value={search}
									autoComplete="off"
									placeholder="Name or phone"
									className="pl-9"
									onChange={(event) => setSearch(event.target.value)}
								/>
							</div>
							<FieldDescription>Two or more characters to search.</FieldDescription>
						</Field>

						{searchEnabled ? (
							<div className="max-h-52 overflow-y-auto border border-border">
								{searchResults === undefined ? (
									<ul className="divide-y divide-border">
										{Array.from({ length: 3 }).map((_, index) => (
											<li key={index} className="px-3 py-2.5">
												<Skeleton className="mb-1 h-3.5 w-32" />
												<Skeleton className="h-3 w-24" />
											</li>
										))}
									</ul>
								) : searchResults.clients.length === 0 ? (
									<p className="px-3 py-6 text-center text-xs text-muted-foreground">
										No matches. Register a walk-in below.
									</p>
								) : (
									<ul className="divide-y divide-border">
										{searchResults.clients.map((client) => (
											<li key={client.id}>
												<button
													type="button"
													className={cn(
														"flex w-full items-start gap-2 px-3 py-2.5 text-left",
														"transition-colors duration-150 ease-out hover:bg-muted/60",
														"active:bg-muted motion-reduce:active:bg-muted/60",
													)}
													onClick={() => pickClient(client)}
												>
													<UserCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
													<span className="min-w-0 flex-1">
														<span className="block truncate text-xs font-semibold">{client.name}</span>
														<span className="block truncate text-[11px] text-muted-foreground">
															{client.phone ?? "No phone"}
														</span>
													</span>
													<span className="shrink-0 text-[10px] font-medium text-muted-foreground">
														{client.hasAccount ? "Account" : client.isWalkIn ? "Walk-in" : "Client"}
													</span>
												</button>
											</li>
										))}
									</ul>
								)}
							</div>
						) : null}

						<div className="border-t border-border pt-3">
							<Button
								type="button"
								variant={showWalkIn ? "secondary" : "outline"}
								size="sm"
								className="w-full"
								onClick={() => setShowWalkIn((open) => !open)}
							>
								<UserPlus className="size-4" aria-hidden />
								{showWalkIn ? "Hide walk-in form" : "Register walk-in"}
							</Button>
						</div>

						{showWalkIn ? (
							<form className="border border-border bg-muted/20 p-3" noValidate onSubmit={handleSaveWalkIn}>
								<FieldGroup>
									<Field data-invalid={walkInErrors.name ? true : undefined}>
										<FieldLabel htmlFor={nameId}>Name</FieldLabel>
										<Input
											id={nameId}
											value={walkInDraft.name}
											autoComplete="name"
											disabled={isSavingWalkIn}
											aria-invalid={walkInErrors.name ? true : undefined}
											onChange={(event) => updateWalkInField("name", event.target.value)}
										/>
										<FieldError>{walkInErrors.name}</FieldError>
									</Field>
									<Field>
										<FieldLabel htmlFor={phoneId}>Phone</FieldLabel>
										<Input
											id={phoneId}
											value={walkInDraft.phone}
											autoComplete="tel"
											inputMode="tel"
											disabled={isSavingWalkIn}
											onChange={(event) => updateWalkInField("phone", event.target.value)}
										/>
										<FieldDescription>Helps match repeat visits.</FieldDescription>
									</Field>
									<Field>
										<FieldLabel htmlFor={emailId}>Email</FieldLabel>
										<Input
											id={emailId}
											value={walkInDraft.email}
											autoComplete="email"
											inputMode="email"
											disabled={isSavingWalkIn}
											onChange={(event) => updateWalkInField("email", event.target.value)}
										/>
									</Field>
									<Field>
										<FieldLabel htmlFor={pickupId}>Pickup address</FieldLabel>
										<Input
											id={pickupId}
											value={walkInDraft.pickupPoint}
											autoComplete="street-address"
											placeholder="Estate, street, or landmark"
											disabled={isSavingWalkIn}
											onChange={(event) =>
												updateWalkInField("pickupPoint", event.target.value)
											}
										/>
										<FieldDescription>
											Used when logistics orders collect from this customer.
										</FieldDescription>
									</Field>
									<Field>
										<FieldLabel htmlFor={deliveryAddressId}>Return delivery address</FieldLabel>
										<Input
											id={deliveryAddressId}
											value={walkInDraft.deliveryAddress}
											autoComplete="shipping street-address"
											placeholder="Same as pickup if left blank"
											disabled={isSavingWalkIn}
											onChange={(event) =>
												updateWalkInField("deliveryAddress", event.target.value)
											}
										/>
										<FieldDescription>Optional drop-off after processing.</FieldDescription>
									</Field>
								</FieldGroup>
								<Button
									type="submit"
									className="mt-3 w-full"
									disabled={isSavingWalkIn}
									aria-busy={isSavingWalkIn}
								>
									{isSavingWalkIn ? "Saving…" : "Save client"}
								</Button>
							</form>
						) : null}
					</>
				)}
			</div>
		</Panel>
	)
}