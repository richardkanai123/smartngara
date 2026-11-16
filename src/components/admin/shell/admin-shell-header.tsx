"use client"

import { List } from "@phosphor-icons/react"
import { usePathname } from "next/navigation"
import { memo } from "react"

import { Button } from "@/components/ui/button"

import { AdminAccountMenu } from "@/components/admin/shell/admin-account-menu"
import { AdminClock } from "@/components/admin/shell/admin-clock"
import { activeNavItem } from "@/components/admin/shell/admin-nav"

type AdminShellHeaderProps = {
	onOpenMenu: () => void
}

export const AdminShellHeader = memo(function AdminShellHeader({ onOpenMenu }: AdminShellHeaderProps) {
	const pathname = usePathname() ?? "/admin"
	const current = activeNavItem(pathname)

	return (
		<header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background px-4 md:px-6">
			<Button
				type="button"
				variant="outline"
				size="icon"
				className="lg:hidden"
				onClick={onOpenMenu}
				aria-label="Open menu"
			>
				<List weight="bold" />
			</Button>
			<div className="min-w-0 flex-1">
				<h1 className="truncate text-base font-semibold tracking-tight text-foreground md:text-lg">
					{current.section === "dashboard" ? "Admin dashboard" : current.label}
				</h1>
				<p className="hidden truncate text-xs text-muted-foreground sm:block">{current.subtitle}</p>
			</div>
			<AdminClock />
			<span aria-hidden className="hidden h-8 w-px bg-border md:block" />
			<AdminAccountMenu />
		</header>
	)
})
