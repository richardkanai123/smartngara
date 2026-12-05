"use client"

import { useEffect, useState } from "react"

import { parseMoneyInput } from "../invoice-form-utils"

export function useInvoiceRecordPaymentForm(amountDue: number, open: boolean) {
	const [amount, setAmount] = useState(() => String(amountDue))
	const [method, setMethod] = useState<"cash" | "mpesa">("cash")
	const [reference, setReference] = useState("")
	const [notes, setNotes] = useState("")

	useEffect(() => {
		if (open) {
			setAmount(String(amountDue))
		}
	}, [amountDue, open])

	function resetOptionalFields() {
		setReference("")
		setNotes("")
	}

	function validateAmount(): number | null {
		const parsed = parseMoneyInput(amount)
		if (parsed === null || parsed <= 0) return null
		return parsed
	}

	return {
		amount,
		setAmount,
		method,
		setMethod,
		reference,
		setReference,
		notes,
		setNotes,
		resetOptionalFields,
		validateAmount,
	}
}