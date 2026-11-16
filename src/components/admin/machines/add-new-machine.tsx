"use client"

import { api } from "@convex/_generated/api"
import { useMutation } from "convex/react"
import { useId, useRef, useState } from "react"
import { toast } from "sonner"

import { MACHINE_STATUS, TONE_BG, TONE_TEXT } from "@/components/admin/status"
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
import {
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    InputGroupText,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { PlusIcon } from "lucide-react"

const EMPTY_DRAFT = {
    title: "",
    description: "",
    maxWeight: "",
}

type MachineDraft = typeof EMPTY_DRAFT
type DraftErrors = Partial<Record<keyof MachineDraft, string>>

const TITLE_FIELD_ERRORS = new Set([
    "Title is required",
    "A machine with this title already exists",
])

function validateDraft(draft: MachineDraft): DraftErrors {
    const errors: DraftErrors = {}

    if (draft.title.trim().length === 0) {
        errors.title = "Enter a name."
    }

    const weight = draft.maxWeight.trim()
    if (weight.length === 0) {
        errors.maxWeight = "Enter the max load."
    } else {
        const value = Number(weight)
        if (!Number.isFinite(value) || value <= 0) {
            errors.maxWeight = "Enter a weight above 0."
        }
    }

    return errors
}

export default function AddNewMachine() {
    const createMachine = useMutation(api.lib.machines.createMachine)
    const titleId = useId()
    const descriptionId = useId()
    const weightId = useId()
    const [open, setOpen] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [draft, setDraft] = useState<MachineDraft>(EMPTY_DRAFT)
    const [errors, setErrors] = useState<DraftErrors>({})
    const submitLockRef = useRef(false)
    const idle = MACHINE_STATUS.idle

    function handleOpenChange(next: boolean) {
        if (!next && isSubmitting) return
        setOpen(next)
        if (!next) {
            setDraft(EMPTY_DRAFT)
            setErrors({})
        }
    }

    function updateField(key: keyof MachineDraft, value: string) {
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

        const title = draft.title.trim()
        const maxWeight = Number(draft.maxWeight.trim())
        submitLockRef.current = true
        setIsSubmitting(true)
        try {
            await createMachine({
                title,
                description: draft.description.trim(),
                maxWeight,
            })
            toast.success(`Added ${title}`)
            setOpen(false)
            setDraft(EMPTY_DRAFT)
            setErrors({})
        } catch (error) {
            const message =
                error instanceof Error ? error.message : "Could not add machine"
            if (TITLE_FIELD_ERRORS.has(message)) {
                setErrors({ title: message })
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
                Add machine
            </DialogTrigger>
            <DialogContent showCloseButton={!isSubmitting} className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
                <DialogHeader className="pr-8">
                    <DialogTitle>Add machine</DialogTitle>
                    <DialogDescription>Add a machine to the fleet.</DialogDescription>
                </DialogHeader>
                <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
                    <FieldGroup>
                        <Field data-invalid={errors.title ? true : undefined}>
                            <FieldLabel htmlFor={titleId}>Name</FieldLabel>
                            <Input
                                id={titleId}
                                name="title"
                                value={draft.title}
                                autoComplete="off"
                                autoFocus
                                disabled={isSubmitting}
                                aria-invalid={errors.title ? true : undefined}
                                onChange={(event) => updateField("title", event.target.value)}
                            />
                            <FieldDescription>Shown on the fleet board.</FieldDescription>
                            <FieldError>{errors.title}</FieldError>
                        </Field>
                        <Field>
                            <FieldLabel htmlFor={descriptionId}>Description</FieldLabel>
                            <Textarea
                                id={descriptionId}
                                name="description"
                                value={draft.description}
                                rows={3}
                                className="resize-none"
                                disabled={isSubmitting}
                                onChange={(event) => updateField("description", event.target.value)}
                            />
                            <FieldDescription>Location, model, or anything staff should know.</FieldDescription>
                        </Field>
                        <Field data-invalid={errors.maxWeight ? true : undefined}>
                            <FieldLabel htmlFor={weightId}>Max load</FieldLabel>
                            <InputGroup>
                                <InputGroupInput
                                    id={weightId}
                                    name="maxWeight"
                                    inputMode="decimal"
                                    value={draft.maxWeight}
                                    autoComplete="off"
                                    disabled={isSubmitting}
                                    aria-invalid={errors.maxWeight ? true : undefined}
                                    onChange={(event) => updateField("maxWeight", event.target.value)}
                                />
                                <InputGroupAddon align="inline-end">
                                    <InputGroupText>kg</InputGroupText>
                                </InputGroupAddon>
                            </InputGroup>
                            <FieldDescription>Maximum load this machine can handle.</FieldDescription>
                            <FieldError>{errors.maxWeight}</FieldError>
                        </Field>
                        <Field>
                            <FieldTitle>Status</FieldTitle>
                            <p className={cn("flex h-8 items-center gap-2 text-xs font-medium", TONE_TEXT[idle.tone])}>
                                <span aria-hidden className={cn("size-2", TONE_BG[idle.tone])} />
                                {idle.label}
                            </p>
                            <FieldDescription>New machines start idle. Assign an order before it can run.</FieldDescription>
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
                                "Add machine"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
