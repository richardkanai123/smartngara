"use client"

import { useCallback, useMemo, useState } from "react"

import type { InvoiceDetailForAdmin } from "../types"

import { getInvoiceActionPermissions } from "./invoice-action-permissions"
import { InvoiceCancelDialog } from "./invoice-cancel-dialog"
import { InvoiceDetailToolbar } from "./invoice-detail-toolbar"
import { InvoiceEditSheet } from "./invoice-edit-sheet"
import { InvoiceRecordPaymentDialog } from "./invoice-record-payment-dialog"
import { useAsyncAction } from "./use-async-action"
import { useInvoiceDetailMutations } from "./use-invoice-detail-mutations"
import { useInvoiceEditForm } from "./use-invoice-edit-form"
import { useInvoiceRecordPaymentForm } from "./use-invoice-record-payment-form"

type InvoiceDetailActionsProps = {
	detail: InvoiceDetailForAdmin
}

export function InvoiceDetailActions({ detail }: InvoiceDetailActionsProps) {
	const permissions = useMemo(() => getInvoiceActionPermissions(detail), [detail])
	const asyncAction = useAsyncAction()

	const [cancelOpen, setCancelOpen] = useState(false)
	const [editOpen, setEditOpen] = useState(false)
	const [payOpen, setPayOpen] = useState(false)

	const editForm = useInvoiceEditForm({
		detail,
		open: editOpen,
		showPickupFee: permissions.showPickupFee,
		showDeliveryFee: permissions.showDeliveryFee,
	})

	const paymentForm = useInvoiceRecordPaymentForm(detail.amountDue, payOpen)

	const onCancelSuccess = useCallback(() => setCancelOpen(false), [])
	const onEditSuccess = useCallback(() => setEditOpen(false), [])
	const onPaymentSuccess = useCallback(() => setPayOpen(false), [])

	const mutationCallbacks = useMemo(
		() => ({ onCancelSuccess, onEditSuccess, onPaymentSuccess }),
		[onCancelSuccess, onEditSuccess, onPaymentSuccess],
	)

	const { cancel, saveEdit, record, confirmPayment } = useInvoiceDetailMutations(
		detail,
		asyncAction,
		editForm,
		paymentForm,
		mutationCallbacks,
	)

	return (
		<>
			<InvoiceDetailToolbar
				detail={detail}
				permissions={permissions}
				disabled={asyncAction.isBusy}
				isConfirmingPayment={(id) => asyncAction.isKey(`payment-${id}`)}
				onEdit={() => setEditOpen(true)}
				onRecordPayment={() => setPayOpen(true)}
				onCancel={() => setCancelOpen(true)}
				onConfirmPayment={confirmPayment}
			/>

			<InvoiceCancelDialog
				open={cancelOpen}
				invoiceNumber={detail.invoiceNumber}
				busy={asyncAction.isKey("cancel")}
				onOpenChange={setCancelOpen}
				onConfirm={cancel}
			/>

			<InvoiceRecordPaymentDialog
				open={payOpen}
				invoiceNumber={detail.invoiceNumber}
				amountDue={detail.amountDue}
				busy={asyncAction.isKey("pay")}
				form={paymentForm}
				onOpenChange={setPayOpen}
				onSubmit={record}
			/>

			<InvoiceEditSheet
				open={editOpen}
				detail={detail}
				permissions={permissions}
				busy={asyncAction.isKey("edit")}
				form={editForm}
				onOpenChange={setEditOpen}
				onSave={saveEdit}
			/>
		</>
	)
}