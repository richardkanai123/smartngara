import type { ReactNode } from "react"

import { AppChrome } from "@/components/app-chrome"
import { ConvexClientProvider } from "@/components/convex-provider"
import { getToken } from "@/lib/auth-server"

export async function ConvexAuthShell({ children }: { children: ReactNode }) {
	const token = await getToken()

	return (
		<ConvexClientProvider initialToken={token}>
			<AppChrome>{children}</AppChrome>
		</ConvexClientProvider>
	)
}