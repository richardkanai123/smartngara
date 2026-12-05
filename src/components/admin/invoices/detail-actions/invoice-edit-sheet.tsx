"use client"

import { Button } from "@/components/ui/button"
import { FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

import { formatInvoiceMoney } from "../invoice-detail-format"
import type { InvoiceDetailForAdmin } from "../types"

import type { InvoiceActionPermissions } from "./invoice-action-permissions"
import type { useInvoiceEditForm } from "./use-invoice-edit-form"

type EditForm = ReturnType<typeof useInvoiceEditForm>

type InvoiceEditSheetProps = {
	open: boolean
	detail: InvoiceDetailForAdmin
	permissions: InvoiceActionPermissions
	busy: boolean
	form: EditForm
	onOpenChange: (open: boolean) => void
	onSave: () => void
}

export function InvoiceEditSheet({
	open,
	detail,
	permissions,
	busy,
	form,
	onOpenChange,
	onSave,
}: InvoiceEditSheetProps) {
	return (
		<Sheet open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
			<SheetContent side="right" className="flex w-full flex-col gap-0 sm:max-w-md">
				<SheetHeader className="border-b border-border pb-4">
					<SheetTitle>Edit invoice</SheetTitle>
					<SheetDescription>
						Update charges for {detail.invoiceNumber}. Names and quantities stay tied to the order.
					</SheetDescription>
				</SheetHeader>
				<div className="min-h-0 flex-1 overflow-y-auto py-4">
					<div className="flex flex-col gap-4 px-4">
						<ul className="flex flex-col gap-3">
							{detail.lineItems.map((item, index) => (
								<li key={`${item.name}-${index}`} className="space-y-2 border-b border-border pb-3">
									<p className="text-sm font-semibold">
										{item.name}{" "}
										<span className="font-normal text-muted-foreground">× {item.quantity}</span>
									</p>
									<Input
										aria-label={`Unit price for ${item.name}`}
										value={form.unitPrices[index] ?? ""}
										onChange={(event) => form.updateUnitPrice(index, event.target.value)}
										inputMode="decimal"
										className="h-9 tabular-nums"
										placeholder="Unit price"
									/>
									<Input
										aria-label={`Notes for ${item.name}`}
										value={form.lineNotes[index] ?? ""}
										onChange={(event) => form.updateLineNote(index, event.target.value)}
										className="h-9 text-sm"
										placeholder="Line note (optional)"
									/>
								</li>
							))}
						</ul>
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="space-y-1.5">
								<FieldLabel className="text-xs">Processing fee</FieldLabel>
								<Input
									value={form.processingFee}
									onChange={(event) => form.setProcessingFee(event.target.value)}
									inputMode="decimal"
									className="h-9 tabular-nums"
								/>
							</div>
							{detail.order.ironing ? (
								<div className="space-y-1.5">
									<FieldLabel className="text-xs">Ironing fee</FieldLabel>
									<Input
										value={form.ironingFee}
										onChange={(event) => form.setIroningFee(event.target.value)}
										inputMode="decimal"
										className="h-9 tabular-nums"
									/>
								</div>
							) : null}
							{permissions.showPickupFee ? (
								<div className="space-y-1.5">
									<FieldLabel className="text-xs">Pickup fee</FieldLabel>
									<Input
										value={form.pickupFee}
										onChange={(event) => form.setPickupFee(event.target.value)}
										inputMode="decimal"
										className="h-9 tabular-nums"
									/>
								</div>
							) : null}
							{permissions.showDeliveryFee ? (
								<div className="space-y-1.5">
									<FieldLabel className="text-xs">Delivery fee</FieldLabel>
									<Input
										value={form.deliveryFee}
										onChange={(event) => form.setDeliveryFee(event.target.value)}
										inputMode="decimal"
										className="h-9 tabular-nums"
									/>
								</div>
							) : null}
						</div>
						<div className="space-y-1.5">
							<FieldLabel className="text-xs">Invoice notes</FieldLabel>
							<Textarea
								value={form.invoiceNotes}
								onChange={(event) => form.setInvoiceNotes(event.target.value)}
								rows={3}
								className="text-sm"
								placeholder="Visible on the printed invoice"
							/>
						</div>
						<p className="text-xs text-muted-foreground">
							New total{" "}
							<span className="font-semibold tabular-nums text-foreground">
								{form.draftTotal !== null ? formatInvoiceMoney(form.draftTotal) : "—"}
							</span>
							{detail.amountPaid > 0 ? (
								<> · {formatInvoiceMoney(detail.amountPaid)} already paid</>
							) : null}
						</p>
					</div>
				</div>
				<SheetFooter className="border-t border-border pt-4">
					<Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
						Close
					</Button>
					<Button
						type="button"
						disabled={busy || form.draftTotal === null}
						onClick={() => void onSave()}
					>
						{busy ? <Spinner className="size-4" /> : "Save changes"}
					</Button>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	)
}