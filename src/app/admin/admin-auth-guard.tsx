import { api } from "@convex/_generated/api"
import { redirect } from "next/navigation"

import { fetchAuthQuery } from "@/lib/auth-server"

export async function AdminAuthGuard({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	const current = await fetchAuthQuery(
		api.lib.userRoles.getCurrentUserWithRole,
		{},
	)

	if (!current) {
		redirect("/login")
	}

	if (current.role !== "admin") {
		redirect("/")
	}

	return children
}
