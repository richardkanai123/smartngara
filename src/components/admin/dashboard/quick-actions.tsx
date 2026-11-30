import { ArrowRight, Plus, UserPlus, WashingMachine } from "@phosphor-icons/react/dist/ssr"
import type { Icon } from "@phosphor-icons/react"
import Link from "next/link"

import { cn } from "@/lib/utils"

import { ADMIN_INVITE_PATH } from "@/components/admin/shell/admin-nav"

import { panelClass } from "./panel"

const ACTIONS: { href: string; label: string; icon: Icon; primary?: boolean }[] = [
	{ href: "/admin/orders/new", label: "New order", icon: Plus, primary: true },
	{ href: "/admin/machines", label: "Check machines", icon: WashingMachine },
	{ href: ADMIN_INVITE_PATH, label: "Invite users", icon: UserPlus },
]

export function QuickActions() {
	return (
		<section className={cn(panelClass, "p-4")}>
			<h2 className="mb-3 text-sm font-semibold tracking-tight">Quick actions</h2>
			<div className="flex flex-col gap-2">
				{ACTIONS.map((action) => (
					<Link
						key={action.label}
						href={action.href}
						className={cn(
							"group flex h-10 items-center gap-3 border px-3 text-xs font-medium transition-[background-color,border-color,transform] duration-200 active:scale-[0.98]",
							action.primary
								? "border-primary bg-primary text-primary-foreground hover:bg-primary/90"
								: "border-border bg-background hover:border-primary/40 hover:bg-muted/60",
						)}
					>
						<action.icon className="size-4 shrink-0" weight={action.primary ? "bold" : "regular"} />
						<span className="flex-1">{action.label}</span>
						<ArrowRight className="size-3.5 opacity-60 transition-transform duration-200 group-hover:translate-x-0.5" />
					</Link>
				))}
			</div>
		</section>
	)
}
