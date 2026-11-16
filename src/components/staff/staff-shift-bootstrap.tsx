"use client"

import { api } from "@convex/_generated/api"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { useEffect, useRef } from "react"

import { startShiftWithRetry } from "@/lib/start-shift-with-retry"

export function StaffShiftBootstrap() {
	const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
	const status = useQuery(
		api.lib.onboarding.getOnboardingStatus,
		isAuthenticated ? {} : "skip",
	)
	const startShift = useMutation(api.lib.shifts.startShift)
	const inFlightRef = useRef(false)

	useEffect(() => {
		if (isAuthLoading || !isAuthenticated) return
		if (status === undefined || status === null) return
		if (status.role !== "staff" || !status.isComplete) return
		if (inFlightRef.current) return

		inFlightRef.current = true
		void startShiftWithRetry(startShift).finally(() => {
			inFlightRef.current = false
		})
	}, [isAuthLoading, isAuthenticated, status, startShift])

	return null
}
