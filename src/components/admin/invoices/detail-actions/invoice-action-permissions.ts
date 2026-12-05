import {
	needsPickupLeg,
	needsReturnDelivery,
} from "@/components/admin/orders/order-assignment-helpers"

import type { InvoiceDetailForAdmin } from "../types"

export type InvoiceActionPermissions = {
	canEdit: boolean
	canCancel: boolean
	canPay: boolean
	showPickupFee: boolean
	showDeliveryFee: boolean
}

export function getInvoiceActionPermissions(
	detail: InvoiceDetailForAdmin,
): InvoiceActionPermissions {
	const canEdit = detail.status === "pending" || detail.status === "partial"
	const canPay =
		(detail.status === "pending" || detail.status === "partial") && detail.amountDue > 0
	const deliveryKind = detail.delivery?.kind

	return {
		canEdit,
		canCancel: canEdit && detail.amountPaid === 0,
		canPay,
		showPickupFee:
			detail.order.requiresLogistics &&
			deliveryKind !== undefined &&
			needsPickupLeg(deliveryKind),
		showDeliveryFee:
			detail.order.requiresLogistics &&
			deliveryKind !== undefined &&
			needsReturnDelivery(deliveryKind),
	}
}