"use client"

import { api } from "@convex/_generated/api"
import { useConvexAuth, useQuery } from "convex/react"
import { usePathname, useRouter } from "next/navigation"
import { Suspense, useEffect } from "react"

const AUTH_PATHS = new Set(["/login", "/register", "/reset-password"])

function isAdminPath(pathname: string) {
	return pathname === "/admin" || pathname.startsWith("/admin/")
}

export function OnboardingGate({ children }: { children: React.ReactNode }) {
	return (
		<Suspense fallback={children}>
			<OnboardingGateInner>{children}</OnboardingGateInner>
		</Suspense>
	)
}

function OnboardingGateInner({ children }: { children: React.ReactNode }) {
	const pathname = usePathname()
	const router = useRouter()
	const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth()
	const status = useQuery(
		api.lib.onboarding.getOnboardingStatus,
		isAuthenticated ? {} : "skip",
	)

	useEffect(() => {
		if (isAuthLoading || !isAuthenticated) return
		if (status === undefined) return

		const onOnboarding = pathname === "/onboarding"
		const onAuthPage = AUTH_PATHS.has(pathname)
		const onAdmin = isAdminPath(pathname)

		if (status === null) return

		if (status.skipOnboarding || status.role === "admin") {
			if (onOnboarding) {
				router.replace("/admin")
			}
			return
		}

		if (status.isComplete) {
			if (onOnboarding) {
				router.replace("/")
			}
			return
		}

		if (!onOnboarding && !onAuthPage && !onAdmin) {
			router.replace("/onboarding")
		}
	}, [isAuthLoading, isAuthenticated, status, pathname, router])

	return children
}
