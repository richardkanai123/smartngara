"use client"

import { ArrowSquareOut, CaretDown, List, SignOut } from "@phosphor-icons/react"
import { format } from "date-fns"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { type ReactNode, useEffect, useState, useSyncExternalStore, useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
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
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

import { ADMIN_NAV, activeNavItem } from "./admin-nav"

function Brand() {
	return (
		<Link href="/admin" className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-5">
			<Image src="/rounded.png" alt="" width={32} height={32} className="size-8" />
			<div className="min-w-0 leading-tight">
				<p className="text-sm font-semibold text-sidebar-foreground">Smart Ngara</p>
				<p className="text-[11px] text-muted-foreground">Laundry POS</p>
			</div>
		</Link>
	)
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
	const pathname = usePathname() ?? "/admin"
	const active = activeNavItem(pathname)

	return (
		<nav aria-label="Admin" className="flex flex-col gap-0.5 px-3 py-4">
			{ADMIN_NAV.map((item) => {
				const isActive = item.section === active.section
				return (
					<Link
						key={item.section}
						href={item.href}
						onClick={onNavigate}
						aria-current={isActive ? "page" : undefined}
						className={cn(
							"group relative flex items-center gap-3 px-3 py-2.5 text-[13px] transition-colors duration-200",
							isActive
								? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
								: "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
						)}
					>
						<span
							aria-hidden
							className={cn(
								"absolute inset-y-1.5 left-0 w-0.5 bg-primary transition-opacity",
								isActive ? "opacity-100" : "opacity-0",
							)}
						/>
						<item.icon
							className={cn("size-[18px] shrink-0", isActive && "text-primary")}
							weight={isActive ? "fill" : "regular"}
						/>
						{item.label}
					</Link>
				)
			})}
		</nav>
	)
}

function SidebarFooter() {
	return (
		<div className="mt-auto border-t border-sidebar-border p-3">
			<Link
				href="/"
				className="flex items-center justify-between px-3 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
			>
				Open POS
				<ArrowSquareOut className="size-4" />
			</Link>
		</div>
	)
}

function Clock() {
	const [now, setNow] = useState<Date | null>(null)

	useEffect(() => {
		setNow(new Date())
		const timer = setInterval(() => setNow(new Date()), 30_000)
		return () => clearInterval(timer)
	}, [])

	return (
		<p className="hidden min-w-36 text-right text-xs leading-tight text-muted-foreground tabular-nums md:block">
			{now ? (
				<>
					<span className="block text-foreground">{format(now, "EEE, d MMM yyyy")}</span>
					{format(now, "h:mm a")}
				</>
			) : null}
		</p>
	)
}

const subscribeNoop = () => () => {}

function AccountMenu() {
	const router = useRouter()
	const { theme, setTheme } = useTheme()
	const { data: session } = authClient.useSession()
	const hydrated = useSyncExternalStore(
		subscribeNoop,
		() => true,
		() => false,
	)
	const [signingOut, startSignOut] = useTransition()
	const name = (hydrated && (session?.user?.name || session?.user?.email)) || "Admin"
	const initial = name.trim()[0]?.toUpperCase() ?? "A"

	function signOut() {
		startSignOut(async () => {
			await authClient.signOut({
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
					<span className="block text-[11px] text-muted-foreground">Shop admin</span>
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
}

export function AdminShell({ children }: { children: ReactNode }) {
	const pathname = usePathname() ?? "/admin"
	const current = activeNavItem(pathname)
	const [menuOpen, setMenuOpen] = useState(false)

	return (
		<div className="flex h-full min-h-0 w-full bg-background">
			<aside className="hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
				<Brand />
				<NavLinks />
				<SidebarFooter />
			</aside>

			<div className="flex min-h-0 min-w-0 flex-1 flex-col">
				<header className="flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background px-4 md:px-6">
					<Button
						type="button"
						variant="outline"
						size="icon"
						className="lg:hidden"
						onClick={() => setMenuOpen(true)}
						aria-label="Open menu"
					>
						<List weight="bold" />
					</Button>
					<div className="min-w-0 flex-1">
						<h1 className="truncate text-base font-semibold tracking-tight text-foreground md:text-lg">
							{current.section === "dashboard" ? "Admin dashboard" : current.label}
						</h1>
						<p className="hidden truncate text-xs text-muted-foreground sm:block">{current.subtitle}</p>
					</div>
					<Clock />
					<span aria-hidden className="hidden h-8 w-px bg-border md:block" />
					<AccountMenu />
				</header>

				<main className="min-h-0 flex-1 overflow-y-auto bg-[color-mix(in_oklch,var(--muted)_40%,var(--background))]">
					{children}
				</main>
			</div>

			<Sheet open={menuOpen} onOpenChange={setMenuOpen}>
				<SheetContent side="left" className="w-[min(17rem,85vw)] gap-0 border-sidebar-border bg-sidebar p-0">
					<SheetTitle className="sr-only">Admin menu</SheetTitle>
					<Brand />
					<NavLinks onNavigate={() => setMenuOpen(false)} />
					<SidebarFooter />
				</SheetContent>
			</Sheet>
		</div>
	)
}
