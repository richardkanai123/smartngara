import dynamic from "next/dynamic"

import { AdminOpsSkeleton } from "@/components/admin/ops/admin-ops-skeleton"

const AdminOpsDashboard = dynamic(
	() =>
		import("@/components/admin/ops/admin-ops-dashboard").then((m) => ({
			default: m.AdminOpsDashboard,
		})),
	{ loading: () => <AdminOpsSkeleton /> },
)

export default function AdminPage() {
	return (
		<div className="min-h-[calc(100dvh-var(--app-header-space))] bg-background text-foreground">
			<AdminOpsDashboard />
		</div>
	)
}
