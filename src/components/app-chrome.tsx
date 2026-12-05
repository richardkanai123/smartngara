import type { ReactNode } from "react"

import Header from "@/components/layout/header"
import { Toaster } from "@/components/ui/sonner"

export function AppChrome({ children }: { children: ReactNode }) {
	return (
		<>
			<div className="flex min-h-dvh flex-col">
				<div className="w-full shrink-0">
					<Header />
				</div>
				<main className="min-h-0 flex-1 pt-(--app-header-space) pb-(--app-footer-space)">{children}</main>
			</div>
			<Toaster position="top-center" richColors closeButton />
		</>
	)
}