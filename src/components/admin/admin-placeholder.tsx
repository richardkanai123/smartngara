import { ArrowLeft } from "@phosphor-icons/react/dist/ssr"
import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { MachineFigure } from "./art/machine-figure"
import { PersonFigure } from "./art/person-art"
import { panelClass } from "./dashboard/panel"
import { type AdminSection, navItemFor } from "./shell/admin-nav"

type PlaceholderSection = Exclude<AdminSection, "dashboard">

const BLURB: Record<PlaceholderSection, string> = {
	orders: "Search, filter and update every order from drop-off to delivery. Recent order activity is on the dashboard for now.",
	deliveries: "Live delivery runs are listed under Deliveries in the sidebar.",
	invoices: "Billing and payment tracking. See the Invoices page in the sidebar for recent activity.",
	machines: "A full fleet view with status history and maintenance notes. Live status for each machine is on the dashboard for now.",
	racks: "Storage rack labels, capacity, and status. See the Racks page in the sidebar for the live list.",
	staff: "Roster, shifts and contact details for your team. Invite users from Staff → invite.",
	shifts: "Clock-ins and shift history. Use Shifts in the sidebar.",
	couriers: "Courier roster, vehicles, and dispatch availability. Invite couriers from Staff → invite.",
	customers: "Client profiles with order history and contact details.",
	reports: "Revenue, order volume and machine use over time.",
	settings: "Shop configuration and preferences.",
}

function SectionFigure({ section }: { section: PlaceholderSection }) {
	switch (section) {
		case "orders":
			return <Image src="/orders.svg" alt="" width={112} height={112} unoptimized className="w-28" />
		case "machines":
			return (
				<div className="flex items-end gap-3">
					<MachineFigure status="working" className="w-20" />
					<MachineFigure status="idle" className="w-20" />
					<MachineFigure status="unavailable" className="w-20" />
				</div>
			)
		case "staff":
			return <PersonFigure kind="staff" className="w-24" />
		case "couriers":
			return <PersonFigure kind="courier" className="w-24" />
		default: {
			const Icon = navItemFor(section).icon
			return (
				<div className="flex size-24 items-center justify-center border border-primary/20 bg-primary/10 text-primary">
					<Icon className="size-12" weight="duotone" />
				</div>
			)
		}
	}
}

export function AdminPlaceholder({
	section,
	action,
}: {
	section: PlaceholderSection
	action?: ReactNode
}) {
	const item = navItemFor(section)

	return (
		<div className="mx-auto w-full max-w-[1680px] p-4 md:p-6">
			{action ? <div className="mb-4 flex justify-end">{action}</div> : null}
			<section className={cn(panelClass, "flex flex-col items-center gap-6 px-6 py-16 text-center md:py-24")}>
				<SectionFigure section={section} />
				<div className="flex max-w-md flex-col gap-2">
					<h2 className="text-base font-semibold tracking-tight">{item.label} is coming soon</h2>
					<p className="text-xs leading-relaxed text-muted-foreground">{BLURB[section]}</p>
				</div>
				<Link href="/admin" className={cn(buttonVariants({ variant: "outline" }), "h-9 gap-2 px-4")}>
					<ArrowLeft className="size-3.5" />
					Back to dashboard
				</Link>
			</section>
		</div>
	)
}
