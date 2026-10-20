import { Suspense } from "react"

import { AdminAuthGuard } from "./admin-auth-guard"

export default function AdminLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	return (
		<Suspense
			fallback={
				<div className="px-4 py-10 text-sm text-muted-foreground">Loading…</div>
			}
		>
			<AdminAuthGuard>{children}</AdminAuthGuard>
		</Suspense>
	)
}
