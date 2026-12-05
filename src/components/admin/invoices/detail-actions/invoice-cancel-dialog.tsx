"use client"

import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog"

type InvoiceCancelDialogProps = {
	open: boolean
	invoiceNumber: string
	busy: boolean
	onOpenChange: (open: boolean) => void
	onConfirm: () => void
}

export function InvoiceCancelDialog({
	open,
	invoiceNumber,
	busy,
	onOpenChange,
	onConfirm,
}: InvoiceCancelDialogProps) {
	return (
		<Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
			<DialogContent showCloseButton={!busy}>
				<DialogHeader>
					<DialogTitle>Cancel invoice</DialogTitle>
					<DialogDescription>
						Cancel <span className="font-mono font-medium text-foreground">{invoiceNumber}</span>
						? The order may need a new invoice before marking ready. This cannot be undone.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
						Keep invoice
					</Button>
					<Button type="button" variant="destructive" disabled={busy} onClick={() => void onConfirm()}>
						{busy ? "Cancelling…" : "Cancel invoice"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}