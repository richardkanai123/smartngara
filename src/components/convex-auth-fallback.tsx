"use client"

import { AppChrome } from "@/components/app-chrome"
import { ConvexClientProvider } from "@/components/convex-provider"

/** Suspense fallback — must not render route `children` (Next.js prerender rules). */
export function ConvexAuthFallback() {
	return (
		<ConvexClientProvider>
			<AppChrome>
				<div className="flex flex-1 items-center justify-center px-4 py-16 text-sm text-muted-foreground">
					Loading…
				</div>
			</AppChrome>
		</ConvexClientProvider>
	)
}