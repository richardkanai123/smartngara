import {
	ChartBar,
	Clock,
	GearSix,
	House,
	Invoice,
	NavigationArrow,
	Receipt,
	Stack,
	Truck,
	UserCircle,
	UsersThree,
	WashingMachine,
} from "@phosphor-icons/react/dist/ssr"
import type { Icon } from "@phosphor-icons/react"

/** Team invites (client, courier, staff). Lives under Staff in the nav tree. */
export const ADMIN_INVITE_PATH = "/admin/staff/invite" as const

export type AdminSection =
	| "dashboard"
	| "orders"
	| "deliveries"
	| "invoices"
	| "machines"
	| "racks"
	| "staff"
	| "shifts"
	| "couriers"
	| "customers"
	| "reports"
	| "settings"

export type AdminNavItem = {
	id: string
	section: AdminSection
	href: string
	label: string
	subtitle: string
	icon: Icon
}

export const ADMIN_NAV: AdminNavItem[] = [
	{
		id: "dashboard",
		section: "dashboard",
		href: "/admin",
		label: "Dashboard",
		subtitle: "Today across the shop",
		icon: House,
	},
	{
		id: "orders",
		section: "orders",
		href: "/admin/orders",
		label: "Orders",
		subtitle: "Every order, from drop-off to delivery",
		icon: Receipt,
	},
	{
		id: "deliveries",
		section: "deliveries",
		href: "/admin/deliveries",
		label: "Deliveries",
		subtitle: "Pickup and return runs on the road",
		icon: NavigationArrow,
	},
	{
		id: "invoices",
		section: "invoices",
		href: "/admin/invoices",
		label: "Invoices",
		subtitle: "Billing and payments",
		icon: Invoice,
	},
	{
		id: "machines",
		section: "machines",
		href: "/admin/machines",
		label: "Machines",
		subtitle: "Washer and dryer fleet",
		icon: WashingMachine,
	},
	{
		id: "racks",
		section: "racks",
		href: "/admin/racks",
		label: "Racks",
		subtitle: "Storage and rack status",
		icon: Stack,
	},
	{
		id: "staff",
		section: "staff",
		href: "/admin/staff",
		label: "Staff",
		subtitle: "Team roster and shifts",
		icon: UsersThree,
	},
	{
		id: "shifts",
		section: "shifts",
		href: "/admin/shifts",
		label: "Shifts",
		subtitle: "Clock-ins and shift history",
		icon: Clock,
	},
	{
		id: "couriers",
		section: "couriers",
		href: "/admin/couriers",
		label: "Couriers",
		subtitle: "Driver roster and availability",
		icon: Truck,
	},
	{
		id: "customers",
		section: "customers",
		href: "/admin/customers",
		label: "Customers",
		subtitle: "Client records and history",
		icon: UserCircle,
	},
	{
		id: "reports",
		section: "reports",
		href: "/admin/reports",
		label: "Reports",
		subtitle: "Revenue and throughput",
		icon: ChartBar,
	},
	{
		id: "settings",
		section: "settings",
		href: "/admin/settings",
		label: "Settings",
		subtitle: "Shop configuration",
		icon: GearSix,
	},
]

export function navItemFor(section: AdminSection) {
	return ADMIN_NAV.find((item) => item.section === section) ?? ADMIN_NAV[0]
}

function navItemMatchesPath(item: AdminNavItem, pathname: string) {
	return pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`))
}

export function activeNavItem(pathname: string) {
	const matches = ADMIN_NAV.filter((item) => navItemMatchesPath(item, pathname))
	if (matches.length === 0) {
		return ADMIN_NAV[0]
	}
	return matches.reduce((best, item) => (item.href.length > best.href.length ? item : best))
}

export function isNavItemActive(item: AdminNavItem, pathname: string) {
	const active = activeNavItem(pathname)
	return active.id === item.id
}