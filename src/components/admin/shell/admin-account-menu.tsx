"use client"

import { CaretDown, SignOut } from "@phosphor-icons/react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { memo, useSyncExternalStore, useTransition } from "react"
import { toast } from "sonner"

import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { api } from "@convex/_generated/api"
import { useMutation, useQuery } from "convex/react"

import { authClient } from "@/lib/auth-client"
import { formatAppRole } from "@/lib/auth-helpers"
import { signOutWithShift } from "@/lib/sign-out-with-shift"

const subscribeNoop = () => () => { }

export const AdminAccountMenu = memo(function AdminAccountMenu() {
	const router = useRouter()
	const { theme, setTheme } = useTheme()
	const { data: session } = authClient.useSession()
	const role = useQuery(api.lib.userRoles.getMyRole)
	const hydrated = useSyncExternalStore(
		subscribeNoop,
		() => true,
		() => false,
	)
	const [signingOut, startSignOut] = useTransition()
	const endShift = useMutation(api.lib.shifts.endShift)
	const name = (hydrated && (session?.user?.name || session?.user?.email)) || "Admin"
	const initial = name.trim()[0]?.toUpperCase() ?? "A"
	const roleLabel = role === undefined ? "\u00a0" : formatAppRole(role)

	function signOut() {
		startSignOut(async () => {
			try {
				await signOutWithShift(endShift, {
					fetchOptions: {
						onSuccess: () => {
							router.replace("/login")
							router.refresh()
						},
						onError: ({ error }) => {
							toast.error(error.message || "Could not sign out")
						},
					},
				})
			} catch (error) {
				const message =
					error instanceof Error ? error.message : "Could not sign out"
				toast.error(message)
			}
		})
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				render={
					<button
						type="button"
						className="flex items-center gap-2.5 border border-transparent py-1 pr-1 pl-1 transition-colors hover:border-border hover:bg-muted/60 sm:pr-2.5"
					/>
				}
			>
				<span className="flex size-8 items-center justify-center bg-primary text-xs font-semibold text-primary-foreground">
					{initial}
				</span>
				<span className="hidden min-w-0 text-left leading-tight sm:block">
					<span className="block max-w-36 truncate text-xs font-medium text-foreground">{name}</span>
					<span className="block text-[11px] text-muted-foreground">{roleLabel}</span>
				</span>
				<CaretDown className="hidden size-3.5 text-muted-foreground sm:block" />
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-52">
				<DropdownMenuGroup>
					<DropdownMenuLabel>Theme</DropdownMenuLabel>
					<DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={(value) => setTheme(String(value))}>
						<DropdownMenuRadioItem value="light">Light</DropdownMenuRadioItem>
						<DropdownMenuRadioItem value="dark">Dark</DropdownMenuRadioItem>
						<DropdownMenuRadioItem value="system">System</DropdownMenuRadioItem>
					</DropdownMenuRadioGroup>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem variant="destructive" disabled={signingOut} onClick={signOut}>
					<SignOut />
					{signingOut ? "Signing out…" : "Sign out"}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	)
})
