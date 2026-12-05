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
import { FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

import { formatInvoiceMoney } from "../invoice-detail-format"

import type { useInvoiceRecordPaymentForm } from "./use-invoice-record-payment-form"

type PaymentForm = ReturnType<typeof useInvoiceRecordPaymentForm>

type InvoiceRecordPaymentDialogProps = {
	open: boolean
	invoiceNumber: string
	amountDue: number
	busy: boolean
	form: PaymentForm
	onOpenChange: (open: boolean) => void
	onSubmit: () => void
}

export function InvoiceRecordPaymentDialog({
	open,
	invoiceNumber,
	amountDue,
	busy,
	form,
	onOpenChange,
	onSubmit,
}: InvoiceRecordPaymentDialogProps) {
	return (
		<Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
			<DialogContent showCloseButton={!busy}>
				<DialogHeader>
					<DialogTitle>Record payment</DialogTitle>
					<DialogDescription>
						{formatInvoiceMoney(amountDue)} due on {invoiceNumber}.
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col gap-3 py-2">
					<div className="space-y-1.5">
						<FieldLabel className="text-xs">Amount</FieldLabel>
						<Input
							value={form.amount}
							onChange={(event) => form.setAmount(event.target.value)}
							inputMode="decimal"
							className="h-9 tabular-nums"
						/>
						<FieldDescription>Up to {formatInvoiceMoney(amountDue)}.</FieldDescription>
					</div>
					<div className="space-y-1.5">
						<FieldLabel className="text-xs">Method</FieldLabel>
						<Select
							value={form.method}
							onValueChange={(value) => form.setMethod(value as "cash" | "mpesa")}
						>
							<SelectTrigger className="h-9 w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="cash">Cash</SelectItem>
								<SelectItem value="mpesa">M-Pesa</SelectItem>
							</SelectContent>
						</Select>
					</div>
					{form.method === "mpesa" ? (
						<div className="space-y-1.5">
							<FieldLabel className="text-xs">M-Pesa reference</FieldLabel>
							<Input
								value={form.reference}
								onChange={(event) => form.setReference(event.target.value)}
								className="h-9"
								placeholder="Confirmation code"
							/>
						</div>
					) : null}
					<div className="space-y-1.5">
						<FieldLabel className="text-xs">Notes (optional)</FieldLabel>
						<Textarea
							value={form.notes}
							onChange={(event) => form.setNotes(event.target.value)}
							rows={2}
							className="text-sm"
						/>
					</div>
				</div>
				<DialogFooter>
					<Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
						Close
					</Button>
					<Button type="button" disabled={busy} onClick={() => void onSubmit()}>
						{busy ? <Spinner className="size-4" /> : "Record payment"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}