import { Suspense } from "react"

import { AdminInvitePanel } from "@/components/admin/admin-invite-panel"

export default function AdminInvitesPage() {
	return (
		<Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading…</div>}>
			<AdminInvitePanel />
		</Suspense>
	)
}