"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { Plus, Trash } from "@phosphor-icons/react"
import { useMutation, useQuery } from "convex/react"
import { useId, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { Panel } from "@/components/admin/dashboard/panel"
import { Button } from "@/components/ui/button"
import {
	Field,
	FieldContent,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	InputGroupText,
} from "@/components/ui/input-group"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

import type { CounterSession, SelectedCounterClient } from "./types"

type OrderLine = {
	key: string
	name: string
	quantity: string
}

type LogisticsKind = "pickup-only" | "delivery-only" | "round-trip"

type OrderDraftErrors = {
	items?: string
	handler?: string
	logistics?: string
	pickupCourier?: string
	lines?: Record<string, string | undefined>
}

const LOGISTICS_KIND_LABEL: Record<LogisticsKind, string> = {
	"pickup-only": "Pickup only",
	"round-trip": "Round trip",
	"delivery-only": "Delivery only",
}

function newLine(): OrderLine {
	return {
		key: crypto.randomUUID(),
		name: "",
		quantity: "1",
	}
}

type CounterOrderPanelProps = {
	client: SelectedCounterClient | null
	session: CounterSession
	onOrderCreated: () => void
}

export function CounterOrderPanel({ client, session, onOrderCreated }: CounterOrderPanelProps) {
	const instructionsId = useId()
	const weightId = useId()
	const handlerId = useId()
	const rackIdField = useId()

	const createOrder = useMutation(api.lib.orders.createCounterOrder)
	const availableRacks = useQuery(api.lib.racks.listAvailableRacks, {})

	const [lines, setLines] = useState<OrderLine[]>([newLine()])
	const [requiresLogistics, setRequiresLogistics] = useState(false)
	const [logisticsKind, setLogisticsKind] = useState<LogisticsKind>("round-trip")
	const [pickupCourierId, setPickupCourierId] = useState<Id<"couriers"> | undefined>()
	const [deliveryAddressOverride, setDeliveryAddressOverride] = useState("")
	const couriers = useQuery(
		api.lib.deliveries.listCouriersForDispatch,
		requiresLogistics ? {} : "skip",
	)
	const [ironing, setIroning] = useState(false)
	const [instructions, setInstructions] = useState("")
	const [weight, setWeight] = useState("")
	const [rackId, setRackId] = useState<Id<"racks"> | undefined>()
	const [handlerIdValue, setHandlerIdValue] = useState<Id<"staff"> | undefined>()
	const [errors, setErrors] = useState<OrderDraftErrors>({})
	const [isSubmitting, setIsSubmitting] = useState(false)
	const submitLockRef = useRef(false)

	const isAdmin = session.role === "admin"
	const staffReady = session.role === "staff" && session.staff?.onDuty
	const canSubmit = Boolean(client) && (staffReady || isAdmin)

	const selectedHandler = useMemo(
		() =>
			handlerIdValue
				? session.onDutyStaff.find((member) => member.id === handlerIdValue)
				: undefined,
		[handlerIdValue, session.onDutyStaff],
	)

	const selectedRack = useMemo(
		() => (rackId ? availableRacks?.find((rack) => rack.id === rackId) : undefined),
		[rackId, availableRacks],
	)

	function formatRackLabel(rack: { label: string; location: string }) {
		return `${rack.label} · ${rack.location}`
	}

	function updateLine(key: string, patch: Partial<OrderLine>) {
		setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)))
		setErrors((current) => {
			if (!current.lines?.[key]) return current
			const nextLines = { ...current.lines }
			delete nextLines[key]
			if (Object.keys(nextLines).length === 0) {
				const { lines: _lines, ...rest } = current
				return rest
			}
			return { ...current, lines: nextLines }
		})
	}

	function removeLine(key: string) {
		setLines((current) => (current.length <= 1 ? current : current.filter((line) => line.key !== key)))
	}

	const needsPickupCourier =
		requiresLogistics && (logisticsKind === "pickup-only" || logisticsKind === "round-trip")

	const selectedPickupCourier = useMemo(
		() => (pickupCourierId ? couriers?.find((c) => c.id === pickupCourierId) : undefined),
		[pickupCourierId, couriers],
	)

	function resetDraft() {
		setLines([newLine()])
		setRequiresLogistics(false)
		setLogisticsKind("round-trip")
		setPickupCourierId(undefined)
		setDeliveryAddressOverride("")
		setIroning(false)
		setInstructions("")
		setWeight("")
		setRackId(undefined)
		if (isAdmin) setHandlerIdValue(undefined)
		setErrors({})
	}

	async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault()
		if (!client || isSubmitting || submitLockRef.current) return

		const nextErrors: OrderDraftErrors = {}
		const lineErrors: Record<string, string | undefined> = {}
		const parsedItems: { name: string; quantity: number }[] = []

		for (const line of lines) {
			const name = line.name.trim()
			const quantity = Number(line.quantity.trim())
			if (!name) {
				lineErrors[line.key] = "Name required"
				continue
			}
			if (!Number.isFinite(quantity) || quantity < 1) {
				lineErrors[line.key] = "Qty 1+"
				continue
			}
			parsedItems.push({ name, quantity: Math.floor(quantity) })
		}

		if (parsedItems.length === 0) {
			nextErrors.items = "Add at least one item."
		}
		if (Object.keys(lineErrors).length > 0) {
			nextErrors.lines = lineErrors
		}
		if (isAdmin && !handlerIdValue) {
			nextErrors.handler = "Pick on-duty staff."
		}
		if (requiresLogistics && needsPickupCourier && !pickupCourierId) {
			nextErrors.pickupCourier = "Select a pickup courier."
		}

		if (Object.keys(nextErrors).length > 0) {
			setErrors(nextErrors)
			return
		}

		submitLockRef.current = true
		setIsSubmitting(true)
		try {
			const weightValue = weight.trim()
			const parsedWeight = weightValue.length > 0 ? Number(weightValue) : undefined

			const deliveryAddress = deliveryAddressOverride.trim()

			const result = await createOrder({
				clientId: client.id,
				handledByStaffId: isAdmin && handlerIdValue ? handlerIdValue : undefined,
				items: parsedItems,
				requiresLogistics,
				logisticsKind: requiresLogistics ? logisticsKind : undefined,
				pickupCourierId: needsPickupCourier ? pickupCourierId : undefined,
				deliveryAddress: deliveryAddress.length > 0 ? deliveryAddress : undefined,
				ironing,
				rackId: rackId || undefined,
				instructions: instructions.trim() || undefined,
				weight:
					parsedWeight !== undefined && Number.isFinite(parsedWeight) && parsedWeight > 0
						? parsedWeight
						: undefined,
			})

			toast.success(`Order ${result.orderNumber} created`)
			resetDraft()
			onOrderCreated()
		} catch (error) {
			const message = error instanceof Error ? error.message : "Could not create order"
			if (message.toLowerCase().includes("staff") || message.toLowerCase().includes("duty")) {
				setErrors({ handler: message })
			} else {
				toast.error(message)
			}
		} finally {
			submitLockRef.current = false
			setIsSubmitting(false)
		}
	}

	return (
		<Panel title="New order" meta={client ? client.name : "Select a customer"}>
			<form className="flex flex-col gap-4 px-4 pb-4" noValidate onSubmit={handleSubmit}>
				{session.role === "staff" && session.staff && !session.staff.onDuty ? (
					<p className="border border-border bg-destructive/10 px-3 py-2 text-xs text-destructive">
						Start your shift before taking counter orders.
					</p>
				) : null}

				<fieldset className="min-w-0" disabled={!canSubmit || isSubmitting}>
					<FieldGroup className="gap-4">
						<div className="space-y-2">
							<div className="flex items-center justify-between gap-2">
								<p className="text-xs font-semibold">Line items</p>
								<Button
									type="button"
									variant="outline"
									size="xs"
									onClick={() => setLines((current) => [...current, newLine()])}
								>
									<Plus className="size-3.5" aria-hidden />
									Add line
								</Button>
							</div>
							<ul className="space-y-2">
								{lines.map((line) => (
									<li key={line.key} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_5rem_auto]">
										<Input
											value={line.name}
											placeholder="Wash & fold"
											aria-invalid={errors.lines?.[line.key] ? true : undefined}
											onChange={(event) => updateLine(line.key, { name: event.target.value })}
										/>
										<Input
											value={line.quantity}
											inputMode="numeric"
											aria-label="Quantity"
											aria-invalid={errors.lines?.[line.key] ? true : undefined}
											onChange={(event) => updateLine(line.key, { quantity: event.target.value })}
										/>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											disabled={lines.length <= 1}
											aria-label="Remove line"
											onClick={() => removeLine(line.key)}
										>
											<Trash className="size-4" aria-hidden />
										</Button>
										{errors.lines?.[line.key] ? (
											<p className="text-[11px] text-destructive sm:col-span-3">{errors.lines[line.key]}</p>
										) : null}
									</li>
								))}
							</ul>
							<FieldError>{errors.items}</FieldError>
						</div>

						<div className="space-y-3">
							<p className="text-xs font-semibold text-foreground">Add-ons</p>
							<div className="flex flex-col gap-2">
								<Field
									orientation="horizontal"
									className="items-center justify-between gap-4 rounded-none border border-border bg-muted/20 px-3 py-2.5"
								>
									<FieldContent className="min-w-0 flex-1 gap-1">
										<FieldLabel htmlFor="counter-logistics" className="text-xs font-medium">
											Delivery pickup
										</FieldLabel>
										<FieldDescription className="text-[11px]">
											Courier collection or drop-off for this order.
										</FieldDescription>
									</FieldContent>
									<Switch
										id="counter-logistics"
										className="shrink-0"
										checked={requiresLogistics}
										onCheckedChange={(checked) => {
											setRequiresLogistics(checked)
											if (!checked) {
												setPickupCourierId(undefined)
												setDeliveryAddressOverride("")
												setLogisticsKind("round-trip")
											}
										}}
									/>
								</Field>
								{requiresLogistics ? (
									<div className="flex flex-col gap-3 border border-border bg-muted/20 p-3">
										<Field>
											<FieldLabel className="text-xs">Logistics type</FieldLabel>
											<Select
												value={logisticsKind}
												onValueChange={(value) => {
													const kind = value as LogisticsKind
													setLogisticsKind(kind)
													if (kind === "delivery-only") {
														setPickupCourierId(undefined)
													}
												}}
											>
												<SelectTrigger className="h-10 w-full">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													{(Object.keys(LOGISTICS_KIND_LABEL) as LogisticsKind[]).map((kind) => (
														<SelectItem key={kind} value={kind}>
															{LOGISTICS_KIND_LABEL[kind]}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
											<FieldDescription className="text-[11px]">
												Round trip collects laundry and returns it when ready.
											</FieldDescription>
										</Field>
										{needsPickupCourier ? (
											<Field>
												<FieldLabel className="text-xs">Pickup courier</FieldLabel>
												<Select
													value={pickupCourierId ?? null}
													onValueChange={(value) =>
														setPickupCourierId(value as Id<"couriers">)
													}
												>
													<SelectTrigger className="h-10 w-full">
														{pickupCourierId && selectedPickupCourier ? (
															<span className="line-clamp-1 flex-1 text-left">
																{selectedPickupCourier.name}
															</span>
														) : (
															<SelectValue placeholder="Required at checkout" />
														)}
													</SelectTrigger>
													<SelectContent>
														{(couriers ?? []).length === 0 ? (
															<p className="px-2 py-2 text-xs text-muted-foreground">
																No couriers available
															</p>
														) : (
															couriers?.map((courier) => (
																<SelectItem key={courier.id} value={courier.id}>
																	{courier.name} · {courier.vehicle}
																</SelectItem>
															))
														)}
													</SelectContent>
												</Select>
												<FieldError>{errors.pickupCourier}</FieldError>
											</Field>
										) : null}
										{logisticsKind !== "pickup-only" ? (
											<Field>
												<FieldLabel className="text-xs">Return delivery address</FieldLabel>
												<Input
													value={deliveryAddressOverride}
													onChange={(event) =>
														setDeliveryAddressOverride(event.target.value)
													}
													placeholder="Defaults to client profile"
													className="h-10"
												/>
												<FieldDescription className="text-[11px]">
													Optional override for drop-off after processing.
												</FieldDescription>
											</Field>
										) : null}
									</div>
								) : null}
								<Field
									orientation="horizontal"
									className="items-center justify-between gap-4 rounded-none border border-border bg-muted/20 px-3 py-2.5"
								>
									<FieldContent className="min-w-0 flex-1 gap-1">
										<FieldLabel htmlFor="counter-ironing" className="text-xs font-medium">
											Ironing
										</FieldLabel>
										<FieldDescription className="text-[11px]">
											Press and finish before customer handoff.
										</FieldDescription>
									</FieldContent>
									<Switch
										id="counter-ironing"
										className="shrink-0"
										checked={ironing}
										onCheckedChange={setIroning}
									/>
								</Field>
							</div>
						</div>

						<Separator />

						{isAdmin ? (
							<Field data-invalid={errors.handler ? true : undefined}>
								<FieldLabel htmlFor={handlerId}>Handled by</FieldLabel>
								<Select
									value={handlerIdValue ?? null}
									onValueChange={(value) => {
										setHandlerIdValue(value as Id<"staff">)
										setErrors((current) => {
											if (!current.handler) return current
											const { handler: _handler, ...rest } = current
											return rest
										})
									}}
								>
									<SelectTrigger id={handlerId} className="h-10 w-full">
										{handlerIdValue ? (
											<span className="line-clamp-1 flex-1 text-left">
												{selectedHandler?.name ?? "Staff member"}
											</span>
										) : (
											<SelectValue placeholder="On-duty staff" />
										)}
									</SelectTrigger>
									<SelectContent>
										{session.onDutyStaff.length === 0 ? (
											<p className="px-2 py-2 text-xs text-muted-foreground">No one on duty</p>
										) : (
											session.onDutyStaff.map((member) => (
												<SelectItem key={member.id} value={member.id}>
													{member.name}
												</SelectItem>
											))
										)}
									</SelectContent>
								</Select>
								<FieldError>{errors.handler}</FieldError>
							</Field>
						) : null}

						<Field>
							<FieldLabel htmlFor={rackIdField}>Rack</FieldLabel>
							<Select
								value={rackId ?? null}
								onValueChange={(value) => {
									if (value === "none") {
										setRackId(undefined)
										return
									}
									setRackId(value as Id<"racks">)
								}}
							>
								<SelectTrigger id={rackIdField} className="h-10 w-full">
									{rackId ? (
										<span className="line-clamp-1 flex-1 text-left">
											{selectedRack
												? formatRackLabel(selectedRack)
												: "Rack unavailable"}
										</span>
									) : (
										<SelectValue placeholder="Optional staging rack" />
									)}
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="none">No rack yet</SelectItem>
									{(availableRacks ?? []).map((rack) => (
										<SelectItem key={rack.id} value={rack.id}>
											{rack.label} · {rack.location}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</Field>

						<Field>
							<FieldLabel htmlFor={weightId}>Weight</FieldLabel>
							<InputGroup>
								<InputGroupInput
									id={weightId}
									inputMode="decimal"
									value={weight}
									onChange={(event) => setWeight(event.target.value)}
								/>
								<InputGroupAddon align="inline-end">
									<InputGroupText>kg</InputGroupText>
								</InputGroupAddon>
							</InputGroup>
						</Field>

						<Field>
							<FieldLabel htmlFor={instructionsId}>Notes</FieldLabel>
							<Textarea
								id={instructionsId}
								value={instructions}
								rows={3}
								className="min-h-20 resize-y"
								onChange={(event) => setInstructions(event.target.value)}
							/>
						</Field>
					</FieldGroup>

					<Button
						type="submit"
						size="lg"
						className={cn(
							"mt-2 w-full",
							"transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100",
						)}
						disabled={!canSubmit || isSubmitting}
						aria-busy={isSubmitting}
					>
						{isSubmitting ? "Creating…" : "Create order"}
					</Button>
				</fieldset>
			</form>
		</Panel>
	)
}