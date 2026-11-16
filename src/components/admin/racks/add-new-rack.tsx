"use client"

import { api } from "@convex/_generated/api"
import { useMutation } from "convex/react"
import { useId, useRef, useState } from "react"
import { toast } from "sonner"
import { PlusIcon } from "lucide-react"

import { RACK_SIZE_LABEL, RACK_STATUS, TONE_BG, TONE_TEXT, type RackSize } from "@/components/admin/status"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog"
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

const EMPTY_DRAFT = {
	label: "",
	location: "",
	size: "medium" as RackSize,
	maxOrders: "4",
}

type RackDraft = typeof EMPTY_DRAFT
type DraftErrors = Partial<Record<keyof RackDraft, string>>

const LABEL_FIELD_ERRORS = new Set(["Label is required", "A rack with this label already exists"])

function validateDraft(draft: RackDraft): DraftErrors {
	const errors: DraftErrors = {}

	if (draft.label.trim().length === 0) {
		errors.label = "Enter a label."
	}

	if (draft.location.trim().length === 0) {
		errors.location = "Enter a location."
	}

	const maxOrders = draft.maxOrders.trim()
	if (maxOrders.length === 0) {
		errors.maxOrders = "Enter a capacity."
	} else {
		const value = Number(maxOrders)
		if (!Number.isFinite(value) || value < 1 || !Number.isInteger(value)) {
			errors.maxOrders = "Enter a whole number of at least 1."
		}
	}

	return errors
}

export function AddNewRack() {
	const createRack = useMutation(api.lib.racks.createRack)
	const labelId = useId()
	const locationId = useId()
	const sizeId = useId()
	const maxOrdersId = useId()
	const [open, setOpen] = useState(false)
	const [isSubmitting, setIsSubmitting] = useState(false)
	const [draft, setDraft] = useState<RackDraft>(EMPTY_DRAFT)
	const [errors, setErrors] = useState<DraftErrors>({})
	const submitLockRef = useRef(false)
	const defaultStatus = RACK_STATUS.available

	function handleOpenChange(next: boolean) {
		if (!next && isSubmitting) return
		setOpen(next)
		if (!next) {
			setDraft(EMPTY_DRAFT)
			setErrors({})
		}
	}

	function updateField<K extends keyof RackDraft>(key: K, value: RackDraft[K]) {
		setDraft((current) => ({ ...current, [key]: value }))
		setErrors((current) => {
			if (current[key] === undefined) return current
			const next = { ...current }
			delete next[key]
			return next
		})
	}

	async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault()
		if (isSubmitting || submitLockRef.current) return

		const nextErrors = validateDraft(draft)
		if (Object.keys(nextErrors).length > 0) {
			setErrors(nextErrors)
			return
		}

		const label = draft.label.trim()
		const maxOrders = Number(draft.maxOrders.trim())
		submitLockRef.current = true
		setIsSubmitting(true)
		try {
			await createRack({
				label,
				location: draft.location.trim(),
				size: draft.size,
				maxOrders,
			})
			toast.success(`Added ${label}`)
			setOpen(false)
			setDraft(EMPTY_DRAFT)
			setErrors({})
		} catch (error) {
			const message = error instanceof Error ? error.message : "Could not add rack"
			if (LABEL_FIELD_ERRORS.has(message) || message.includes("label")) {
				setErrors({ label: message })
			} else if (message.includes("Location")) {
				setErrors({ location: message })
			} else {
				toast.error(message)
			}
		} finally {
			submitLockRef.current = false
			setIsSubmitting(false)
		}
	}

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger
				render={
					<Button
						type="button"
						size="lg"
						className="transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100"
					/>
				}
			>
				<PlusIcon className="size-4" />
				Add rack
			</DialogTrigger>
			<DialogContent showCloseButton={!isSubmitting} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
				<DialogHeader className="pr-8">
					<DialogTitle>Add rack</DialogTitle>
					<DialogDescription>Register storage for order pickup and staging.</DialogDescription>
				</DialogHeader>
				<form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
					<FieldGroup>
						<Field data-invalid={errors.label ? true : undefined}>
							<FieldLabel htmlFor={labelId}>Label</FieldLabel>
							<Input
								id={labelId}
								name="label"
								value={draft.label}
								autoComplete="off"
								autoFocus
								disabled={isSubmitting}
								aria-invalid={errors.label ? true : undefined}
								onChange={(event) => updateField("label", event.target.value)}
							/>
							<FieldDescription>Short code staff see on the board.</FieldDescription>
							<FieldError>{errors.label}</FieldError>
						</Field>
						<Field data-invalid={errors.location ? true : undefined}>
							<FieldLabel htmlFor={locationId}>Location</FieldLabel>
							<Input
								id={locationId}
								name="location"
								value={draft.location}
								autoComplete="off"
								disabled={isSubmitting}
								aria-invalid={errors.location ? true : undefined}
								onChange={(event) => updateField("location", event.target.value)}
							/>
							<FieldDescription>Bay, aisle, or zone in the shop.</FieldDescription>
							<FieldError>{errors.location}</FieldError>
						</Field>
						<Field>
							<FieldLabel htmlFor={sizeId}>Size</FieldLabel>
							<Select
								value={draft.size}
								disabled={isSubmitting}
								onValueChange={(value) => updateField("size", value as RackSize)}
							>
								<SelectTrigger id={sizeId} className="h-10 w-full">
									<SelectValue placeholder="Size" />
								</SelectTrigger>
								<SelectContent>
									{(Object.keys(RACK_SIZE_LABEL) as RackSize[]).map((size) => (
										<SelectItem key={size} value={size}>
											{RACK_SIZE_LABEL[size]}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</Field>
						<Field data-invalid={errors.maxOrders ? true : undefined}>
							<FieldLabel htmlFor={maxOrdersId}>Capacity</FieldLabel>
							<InputGroup>
								<InputGroupInput
									id={maxOrdersId}
									name="maxOrders"
									inputMode="numeric"
									value={draft.maxOrders}
									autoComplete="off"
									disabled={isSubmitting}
									aria-invalid={errors.maxOrders ? true : undefined}
									onChange={(event) => updateField("maxOrders", event.target.value)}
								/>
								<InputGroupAddon align="inline-end">
									<InputGroupText>orders</InputGroupText>
								</InputGroupAddon>
							</InputGroup>
							<FieldDescription>Maximum active orders on this rack.</FieldDescription>
							<FieldError>{errors.maxOrders}</FieldError>
						</Field>
						<Field>
							<FieldTitle>Status</FieldTitle>
							<p className={cn("flex h-8 items-center gap-2 text-xs font-medium", TONE_TEXT[defaultStatus.tone])}>
								<span aria-hidden className={cn("size-2", TONE_BG[defaultStatus.tone])} />
								{defaultStatus.label}
							</p>
							<FieldDescription>
								New racks start available. Occupied and full update from active orders.
							</FieldDescription>
						</Field>
					</FieldGroup>
					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							disabled={isSubmitting}
							onClick={() => handleOpenChange(false)}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? (
								<>
									<Spinner data-icon="inline-start" />
									Adding…
								</>
							) : (
								"Add rack"
							)}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	)
}