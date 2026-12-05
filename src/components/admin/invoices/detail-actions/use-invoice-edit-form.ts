"use client"

import { useEffect, useMemo, useState } from "react"

import { parseMoneyInput } from "../invoice-form-utils"
import type { InvoiceDetailForAdmin } from "../types"

type UseInvoiceEditFormArgs = {
	detail: InvoiceDetailForAdmin
	open: boolean
	showPickupFee: boolean
	showDeliveryFee: boolean
}

export function useInvoiceEditForm({
	detail,
	open,
	showPickupFee,
	showDeliveryFee,
}: UseInvoiceEditFormArgs) {
	const [unitPrices, setUnitPrices] = useState(() =>
		detail.lineItems.map((item) => String(item.unitPrice)),
	)
	const [lineNotes, setLineNotes] = useState(() =>
		detail.lineItems.map((item) => item.notes ?? ""),
	)
	const [processingFee, setProcessingFee] = useState(String(detail.processingFee))
	const [ironingFee, setIroningFee] = useState(String(detail.ironingFee))
	const [pickupFee, setPickupFee] = useState(String(detail.pickupFee))
	const [deliveryFee, setDeliveryFee] = useState(String(detail.deliveryFee))
	const [invoiceNotes, setInvoiceNotes] = useState(detail.notes ?? "")

	useEffect(() => {
		if (open) return
		setUnitPrices(detail.lineItems.map((item) => String(item.unitPrice)))
		setLineNotes(detail.lineItems.map((item) => item.notes ?? ""))
		setProcessingFee(String(detail.processingFee))
		setIroningFee(String(detail.ironingFee))
		setPickupFee(String(detail.pickupFee))
		setDeliveryFee(String(detail.deliveryFee))
		setInvoiceNotes(detail.notes ?? "")
	}, [detail, open])

	const draftTotal = useMemo(() => {
		let itemsSubtotal = 0
		for (let i = 0; i < detail.lineItems.length; i++) {
			const unit = parseMoneyInput(unitPrices[i] ?? "")
			if (unit === null) return null
			itemsSubtotal += detail.lineItems[i]!.quantity * unit
		}
		const processing = parseMoneyInput(processingFee)
		const ironing = detail.order.ironing ? parseMoneyInput(ironingFee) : 0
		const pickup = showPickupFee ? parseMoneyInput(pickupFee) : 0
		const delivery = showDeliveryFee ? parseMoneyInput(deliveryFee) : 0
		if (processing === null || ironing === null || pickup === null || delivery === null) {
			return null
		}
		return itemsSubtotal + processing + ironing + pickup + delivery
	}, [
		detail.lineItems,
		detail.order.ironing,
		unitPrices,
		processingFee,
		ironingFee,
		pickupFee,
		deliveryFee,
		showPickupFee,
		showDeliveryFee,
	])

	function updateUnitPrice(index: number, value: string) {
		setUnitPrices((current) => {
			const next = [...current]
			next[index] = value
			return next
		})
	}

	function updateLineNote(index: number, value: string) {
		setLineNotes((current) => {
			const next = [...current]
			next[index] = value
			return next
		})
	}

	function buildPayload():
		| {
			lineItems: { unitPrice: number; notes?: string }[]
			processingFee: number
			ironingFee: number
			pickupFee: number
			deliveryFee: number
			notes?: string
		}
		| { error: string } {
		const parsedLineItems: { unitPrice: number; notes?: string }[] = []
		for (let i = 0; i < detail.lineItems.length; i++) {
			const unit = parseMoneyInput(unitPrices[i] ?? "")
			if (unit === null) {
				return { error: `Invalid unit price for ${detail.lineItems[i]!.name}` }
			}
			const notes = lineNotes[i]?.trim()
			parsedLineItems.push({
				unitPrice: unit,
				notes: notes || undefined,
			})
		}

		const parsedProcessing = parseMoneyInput(processingFee)
		if (parsedProcessing === null) {
			return { error: "Invalid processing fee" }
		}
		const parsedIroning = detail.order.ironing ? parseMoneyInput(ironingFee) : 0
		const parsedPickup = showPickupFee ? parseMoneyInput(pickupFee) : 0
		const parsedDelivery = showDeliveryFee ? parseMoneyInput(deliveryFee) : 0
		if (parsedIroning === null || parsedPickup === null || parsedDelivery === null) {
			return { error: "Invalid fee amount" }
		}

		return {
			lineItems: parsedLineItems,
			processingFee: parsedProcessing,
			ironingFee: parsedIroning,
			pickupFee: parsedPickup,
			deliveryFee: parsedDelivery,
			notes: invoiceNotes.trim() || undefined,
		}
	}

	return {
		unitPrices,
		lineNotes,
		processingFee,
		setProcessingFee,
		ironingFee,
		setIroningFee,
		pickupFee,
		setPickupFee,
		deliveryFee,
		setDeliveryFee,
		invoiceNotes,
		setInvoiceNotes,
		draftTotal,
		updateUnitPrice,
		updateLineNote,
		buildPayload,
	}
}