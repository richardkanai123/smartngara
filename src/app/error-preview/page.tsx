"use client"

import { useSyncExternalStore } from "react"

function useIsClient() {
	return useSyncExternalStore(
		() => () => { },
		() => true,
		() => false,
	)
}

/**
 * Dev utility: visit `/error-preview` in the browser to trigger `error.tsx`.
 * Skips the throw during static prerender so production builds succeed.
 */
export default function ErrorPreviewPage() {
	const isClient = useIsClient()

	if (isClient) {
		throw new Error("Preview the default error screen.")
	}

	return (
		<p className="p-6 text-sm text-muted-foreground" aria-busy="true">
			Loading error preview…
		</p>
	)
}