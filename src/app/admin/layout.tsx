import { Suspense } from "react"

import { AdminShell } from "@/components/admin/shell/admin-shell"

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
			<AdminAuthGuard>
				<div className="fixed inset-0 z-10 flex flex-col bg-background print:static print:inset-auto print:z-auto">
					<AdminShell>{children}</AdminShell>
				</div>
			</AdminAuthGuard>
		</Suspense>
	)
}
