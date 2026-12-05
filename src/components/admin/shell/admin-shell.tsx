"use client"

import { type ReactNode, useCallback, useState } from "react"

import { AdminMobileNavSheet } from "@/components/admin/shell/admin-mobile-nav-sheet"
import { AdminShellHeader } from "@/components/admin/shell/admin-shell-header"
import { AdminSidebar } from "@/components/admin/shell/admin-sidebar"

export function AdminShell({ children }: { children: ReactNode }) {
	const [menuOpen, setMenuOpen] = useState(false)
	const openMenu = useCallback(() => setMenuOpen(true), [])

	return (
		<div className="flex h-full min-h-0 w-full bg-background print:block print:h-auto print:min-h-0">
			<AdminSidebar />
			<div className="flex min-h-0 min-w-0 flex-1 flex-col print:block print:w-full">
				<AdminShellHeader onOpenMenu={openMenu} />

				<main className="min-h-0 flex-1 overflow-y-auto bg-[color-mix(in_oklch,var(--muted)_40%,var(--background))] print:overflow-visible print:bg-white">
					{children}
				</main>
			</div>

			<AdminMobileNavSheet open={menuOpen} onOpenChange={setMenuOpen} />
		</div>
	)
}
