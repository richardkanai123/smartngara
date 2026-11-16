import LogoutBtn from "@/components/auth/logout-btn"
import { memo } from "react"

export const AdminSidebarFooter = memo(function AdminSidebarFooter() {
	return (
		<div className="mt-auto border-t border-sidebar-border p-3">
			<LogoutBtn size="lg" />
		</div>
	)
})
