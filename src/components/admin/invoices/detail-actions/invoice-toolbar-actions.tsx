"use client"

import { PencilSimple, Prohibit, Wallet } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"

import type { InvoiceActionPermissions } from "./invoice-action-permissions"

type InvoiceToolbarActionsProps = {
	permissions: InvoiceActionPermissions
	disabled: boolean
	onEdit: () => void
	onRecordPayment: () => void
	onCancel: () => void
}

export function InvoiceToolbarActions({
	permissions,
	disabled,
	onEdit,
	onRecordPayment,
	onCancel,
}: InvoiceToolbarActionsProps) {
	const showActions =
		permissions.canEdit || permissions.canPay || permissions.canCancel

	if (!showActions) {
		return null
	}

	return (
		<div className="flex flex-wrap items-center gap-2">
			{permissions.canEdit ? (
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={disabled}
					onClick={onEdit}
				>
					<PencilSimple className="size-4" aria-hidden />
					Edit
				</Button>
			) : null}
			{permissions.canPay ? (
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={disabled}
					onClick={onRecordPayment}
				>
					<Wallet className="size-4" aria-hidden />
					Record payment
				</Button>
			) : null}
			{permissions.canCancel ? (
				<Button
					type="button"
					variant="outline"
					size="sm"
					className="text-destructive hover:text-destructive"
					disabled={disabled}
					onClick={onCancel}
				>
					<Prohibit className="size-4" aria-hidden />
					Cancel
				</Button>
			) : null}
		</div>
	)
}