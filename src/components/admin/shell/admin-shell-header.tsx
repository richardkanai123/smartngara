"use client"

import { api } from "@convex/_generated/api"
import { List } from "@phosphor-icons/react"
import { useConvexAuth, useQuery } from "convex/react"
import { usePathname } from "next/navigation"
import { memo } from "react"

import { formatShopFloorSubtitle } from "@/components/admin/dashboard/ops-metrics"
import { Button } from "@/components/ui/button"

import { AdminAccountMenu } from "@/components/admin/shell/admin-account-menu"
import { AdminClock } from "@/components/admin/shell/admin-clock"
import { activeNavItem } from "@/components/admin/shell/admin-nav"

type AdminShellHeaderProps = {
	onOpenMenu: () => void
}

function isDashboardPath(pathname: string) {
	return pathname === "/admin" || pathname === "/admin/"
}

export const AdminShellHeader = memo(function AdminShellHeader({ onOpenMenu }: AdminShellHeaderProps) {
	const pathname = usePathname() ?? "/admin"
	const current = activeNavItem(pathname)
	const onDashboard = isDashboardPath(pathname)
	const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
	const overview = useQuery(
		api.lib.adminDashboard.getOpsOverview,
		onDashboard && isAuthenticated ? {} : "skip",
	)

	const title = onDashboard ? "Shop floor" : current.label
	let subtitle = current.subtitle
	if (onDashboard) {
		if (overview) {
			subtitle = formatShopFloorSubtitle(overview)
		} else if (isAuthLoading || (isAuthenticated && overview === undefined)) {
			subtitle = "Loading live totals…"
		} else {
			subtitle = "Laundry operations overview"
		}
	}

	return (
		<header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background px-4 print:hidden md:px-6">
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
				<h1 className="truncate text-base font-semibold tracking-tight text-foreground md:text-lg">{title}</h1>
				<p className="hidden truncate text-xs text-muted-foreground sm:block">{subtitle}</p>
			</div>
			<AdminClock />
			<span aria-hidden className="hidden h-8 w-px bg-border md:block" />
			<AdminAccountMenu />
		</header>
	)
})