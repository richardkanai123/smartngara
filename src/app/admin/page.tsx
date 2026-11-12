import { Suspense } from "react"

import { AdminDashboard, DashboardSkeleton } from "@/components/admin/dashboard/admin-dashboard"
import { fetchAuthQuery } from "@/lib/auth-server"
import { api } from "@convex/_generated/api"

async function AdminRoleDashboard() {
	const data = await fetchAuthQuery(api.lib.userRoles.getCurrentUserWithRole, {})
	return <AdminDashboard role={data?.role ?? "client"} />
}

export default function AdminPage() {
	return (
		<Suspense fallback={<DashboardSkeleton />}>
			<AdminRoleDashboard />
		</Suspense>
	)
}
