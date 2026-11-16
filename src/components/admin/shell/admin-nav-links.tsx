import Link from "next/link"
import { usePathname } from "next/navigation"
import { memo } from "react"

import { cn } from "@/lib/utils"

import { ADMIN_NAV, isNavItemActive } from "./admin-nav"

type AdminNavLinksProps = {
	onNavigate?: () => void
}

export const AdminNavLinks = memo(function AdminNavLinks({ onNavigate }: AdminNavLinksProps) {
	const pathname = usePathname() ?? "/admin"

	return (
		<nav aria-label="Admin" className="flex flex-col gap-0.5 px-3 py-4">
			{ADMIN_NAV.map((item) => {
				const isActive = isNavItemActive(item, pathname)
				return (
					<Link
						key={item.id}
						href={item.href}
						onClick={onNavigate}
						aria-current={isActive ? "page" : undefined}
						className={cn(
							"group relative flex items-center gap-3 px-3 py-2.5 text-[13px] transition-colors duration-200",
							isActive
								? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
								: "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
						)}
					>
						<span
							aria-hidden
							className={cn(
								"absolute inset-y-1.5 left-0 w-0.5 bg-primary transition-opacity",
								isActive ? "opacity-100" : "opacity-0",
							)}
						/>
						<item.icon
							className={cn("size-[18px] shrink-0", isActive && "text-primary")}
							weight={isActive ? "fill" : "regular"}
						/>
						{item.label}
					</Link>
				)
			})}
		</nav>
	)
})
