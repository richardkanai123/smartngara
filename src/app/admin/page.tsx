import { Suspense } from "react"
import { redirect } from "next/navigation"

import { AdminDashboard, DashboardSkeleton } from "@/components/admin/dashboard/admin-dashboard"
import { fetchAuthQuery } from "@/lib/auth-server"
import { api } from "@convex/_generated/api"

async function AdminRoleDashboard() {
	const data = await fetchAuthQuery(api.lib.userRoles.getCurrentUserWithRole, {})
	if (!data) redirect("/login")
	if (data.role !== "admin") redirect("/")
	return <AdminDashboard />
}

export default function AdminPage() {
	return (
		<Suspense fallback={<DashboardSkeleton />}>
			<AdminRoleDashboard />
		</Suspense>
	)
}
