"use client"

import Link from "next/link"
import { AuthSplit } from "@/components/auth/Authsplit"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "cn"

export type UnAuthedReason = "unauthenticated" | "unauthorized"

const copyByReason: Record<
	UnAuthedReason,
	{ title: string; description: string; asideDescription: string }
> = {
	unauthenticated: {
		title: "Sign in required",
		description:
			"You need to sign in to view this page. Use your Smart Ngara account to continue.",
		asideDescription: "Sign in to manage your business from one account.",
	},
	unauthorized: {
		title: "Access denied",
		description:
			"Your account does not have permission to view this page. Try another account or ask an administrator for access.",
		asideDescription: "Some areas are limited to approved roles.",
	},
}

export type UnAuthedProps = {
	reason?: UnAuthedReason
	title?: string
	description?: string
	asideDescription?: string
	loginHref?: string
	registerHref?: string
	className?: string
}

export function UnAuthed({
	reason = "unauthenticated",
	title,
	description,
	asideDescription,
	loginHref = "/login",
	registerHref = "/register",
	className,
}: UnAuthedProps) {
	const preset = copyByReason[reason]
	const resolvedTitle = title ?? preset.title
	const resolvedDescription = description ?? preset.description
	const resolvedAside = asideDescription ?? preset.asideDescription

	return (
		<div className={cn("mx-auto w-full max-w-4xl", className)}>
			<AuthSplit description={resolvedAside}>
				<div className="flex flex-col gap-6">
					<div>
						<h1 className="font-heading text-2xl tracking-tight text-foreground">
							{resolvedTitle}
						</h1>
						<p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
							{resolvedDescription}
						</p>
					</div>

					<div className="flex flex-col gap-3">
						<Link
							href={loginHref}
							className={cn(
								buttonVariants(),
								"h-11 w-full text-sm uppercase tracking-wide active:scale-[0.98]",
							)}
						>
							Sign in
						</Link>

						{reason === "unauthenticated" ? (
							<p className="text-center text-sm text-muted-foreground">
								No account yet?{" "}
								<Link
									href={registerHref}
									className="text-primary underline-offset-4 hover:underline"
								>
									Create your account
								</Link>
							</p>
						) : (
							<p className="text-center text-sm text-muted-foreground">
								Signed in with the wrong account?{" "}
								<Link
									href={loginHref}
									className="text-primary underline-offset-4 hover:underline"
								>
									Switch account
								</Link>
							</p>
						)}
					</div>
				</div>
			</AuthSplit>
		</div>
	)
}
