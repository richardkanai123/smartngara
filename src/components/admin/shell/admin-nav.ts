import {
	ChartBar,
	GearSix,
	House,
	Receipt,
	Truck,
	UserCircle,
	UsersThree,
	WashingMachine,
} from "@phosphor-icons/react/dist/ssr"
import type { Icon } from "@phosphor-icons/react"

export type AdminSection =
	| "dashboard"
	| "orders"
	| "machines"
	| "staff"
	| "couriers"
	| "customers"
	| "reports"
	| "settings"

export type AdminNavItem = {
	section: AdminSection
	href: string
	label: string
	subtitle: string
	icon: Icon
}

export const ADMIN_NAV: AdminNavItem[] = [
	{ section: "dashboard", href: "/admin", label: "Dashboard", subtitle: "Today across the shop", icon: House },
	{ section: "orders", href: "/admin/orders", label: "Orders", subtitle: "Every order, from drop-off to delivery", icon: Receipt },
	{ section: "machines", href: "/admin/machines", label: "Machines", subtitle: "Washer and dryer fleet", icon: WashingMachine },
	{ section: "staff", href: "/admin/staff", label: "Staff", subtitle: "Team roster and shifts", icon: UsersThree },
	{ section: "couriers", href: "/admin/couriers", label: "Couriers", subtitle: "Pickups and deliveries", icon: Truck },
	{ section: "customers", href: "/admin/customers", label: "Customers", subtitle: "Client records and history", icon: UserCircle },
	{ section: "reports", href: "/admin/reports", label: "Reports", subtitle: "Revenue and throughput", icon: ChartBar },
	{ section: "settings", href: "/admin/settings", label: "Settings", subtitle: "Shop configuration and team invites", icon: GearSix },
]

export function navItemFor(section: AdminSection) {
	return ADMIN_NAV.find((item) => item.section === section) ?? ADMIN_NAV[0]
}

export function activeNavItem(pathname: string) {
	const matches = ADMIN_NAV.filter(
		(item) => pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`)),
	)
	return matches[0] ?? ADMIN_NAV[0]
}
