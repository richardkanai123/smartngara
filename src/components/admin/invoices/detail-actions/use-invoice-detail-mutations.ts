"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { useMutation } from "convex/react"
import { useCallback } from "react"
import { toast } from "sonner"

import type { InvoiceDetailForAdmin } from "../types"

import type { useAsyncAction } from "./use-async-action"
import type { useInvoiceEditForm } from "./use-invoice-edit-form"
import type { useInvoiceRecordPaymentForm } from "./use-invoice-record-payment-form"

type AsyncAction = ReturnType<typeof useAsyncAction>
type EditForm = ReturnType<typeof useInvoiceEditForm>
type PaymentForm = ReturnType<typeof useInvoiceRecordPaymentForm>

export function useInvoiceDetailMutations(
	detail: InvoiceDetailForAdmin,
	asyncAction: AsyncAction,
	editForm: EditForm,
	paymentForm: PaymentForm,
	options: {
		onCancelSuccess: () => void
		onEditSuccess: () => void
		onPaymentSuccess: () => void
	},
) {
	const cancelInvoice = useMutation(api.lib.invoices.cancelInvoiceForAdmin)
	const updateInvoice = useMutation(api.lib.invoices.updateInvoiceForAdmin)
	const recordPayment = useMutation(api.lib.invoices.recordInvoicePayment)
	const updatePaymentStatus = useMutation(api.lib.invoices.updateInvoicePaymentStatus)

	const cancel = useCallback(async () => {
		const result = await asyncAction.run(
			"cancel",
			() => cancelInvoice({ invoiceId: detail.id }),
			{
				successMessage: "Invoice cancelled",
				errorMessage: "Could not cancel invoice",
			},
		)
		if (result !== undefined) {
			options.onCancelSuccess()
		}
	}, [asyncAction, cancelInvoice, detail.id, options])

	const saveEdit = useCallback(async () => {
		const payload = editForm.buildPayload()
		if ("error" in payload) {
			toast.error(payload.error)
			return
		}
		const result = await asyncAction.run(
			"edit",
			() =>
				updateInvoice({
					invoiceId: detail.id,
					...payload,
				}),
			{
				successMessage: "Invoice updated",
				errorMessage: "Could not update invoice",
			},
		)
		if (result !== undefined) {
			options.onEditSuccess()
		}
	}, [asyncAction, detail.id, editForm, options, updateInvoice])

	const record = useCallback(async () => {
		const amount = paymentForm.validateAmount()
		if (amount === null) {
			toast.error("Enter a valid payment amount")
			return
		}
		const result = await asyncAction.run(
			"pay",
			() =>
				recordPayment({
					invoiceId: detail.id,
					amount,
					paymentMethod: paymentForm.method,
					referenceId: paymentForm.method === "mpesa" ? paymentForm.reference.trim() : undefined,
					notes: paymentForm.notes.trim() || undefined,
				}),
			{
				successMessage: "Payment recorded",
				errorMessage: "Could not record payment",
			},
		)
		if (result !== undefined) {
			paymentForm.resetOptionalFields()
			options.onPaymentSuccess()
		}
	}, [asyncAction, detail.id, options, paymentForm, recordPayment])

	const confirmPayment = useCallback(
		async (paymentId: Id<"transactions">) => {
			await asyncAction.run(
				`payment-${paymentId}`,
				() => updatePaymentStatus({ paymentId, status: "confirmed" }),
				{
					successMessage: "Payment confirmed",
					errorMessage: "Could not update payment",
				},
			)
		},
		[asyncAction, updatePaymentStatus],
	)

	return { cancel, saveEdit, record, confirmPayment }
}