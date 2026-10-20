import { Suspense } from "react"
import { AdminInvitePanel } from "@/components/admin/admin-invite-panel"

const AdminInvitePage = () => {
	return (
		<Suspense fallback={<div>Loading...</div>}>
			<AdminInvitePanel />
		</Suspense>
	)
}

export default AdminInvitePage
