"use client"

import { useCallback, useRef, useState } from "react"
import { toast } from "sonner"

export function useAsyncAction() {
	const [busyKey, setBusyKey] = useState<string | null>(null)
	const lockRef = useRef(false)

	const isBusy = busyKey !== null
	const isKey = useCallback((key: string) => busyKey === key, [busyKey])

	const run = useCallback(
		async <T>(
			key: string,
			work: () => Promise<T>,
			options?: { successMessage?: string; errorMessage?: string },
		): Promise<T | undefined> => {
			if (lockRef.current) return undefined
			lockRef.current = true
			setBusyKey(key)
			try {
				const result = await work()
				if (options?.successMessage) {
					toast.success(options.successMessage)
				}
				return result
			} catch (error) {
				const fallback = options?.errorMessage ?? "Something went wrong"
				toast.error(error instanceof Error ? error.message : fallback)
				return undefined
			} finally {
				lockRef.current = false
				setBusyKey(null)
			}
		},
		[],
	)

	return { busyKey, isBusy, isKey, run }
}