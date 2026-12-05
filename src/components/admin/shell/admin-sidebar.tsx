import { memo } from "react"

import { AdminBrand } from "@/components/admin/shell/admin-brand"
import { AdminNavLinks } from "@/components/admin/shell/admin-nav-links"
import { AdminSidebarFooter } from "@/components/admin/shell/admin-sidebar-footer"

export const AdminSidebar = memo(function AdminSidebar() {
	return (
		<aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar print:hidden lg:flex">
			<AdminBrand />
			<AdminNavLinks />
			<AdminSidebarFooter />
		</aside>
	)
})
