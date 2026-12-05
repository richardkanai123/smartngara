import { ArrowRight } from "@phosphor-icons/react/dist/ssr"
import Link from "next/link"
import { forwardRef, type ReactNode } from "react"

import { cn } from "@/lib/utils"

export const panelClass =
	"border border-border bg-card text-card-foreground shadow-[inset_0_1px_0_color-mix(in_oklch,var(--foreground)_5%,transparent)]"

export type PanelHeaderLink = "view-all" | "title"

export const Panel = forwardRef<
	HTMLElement,
	{
		title: string
		meta?: ReactNode
		href?: string
		headerLink?: PanelHeaderLink
		children: ReactNode
		className?: string
		id?: string
	}
>(function Panel({ title, meta, href, headerLink, children, className, id }, ref) {
	const resolvedHeaderLink: PanelHeaderLink | undefined = href
		? (headerLink ?? "view-all")
		: undefined

	return (
		<section
			ref={ref}
			id={id}
			className={cn(panelClass, "flex min-w-0 flex-col", className)}
		>
			<header className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
				<div className="min-w-0 flex-1">
					{resolvedHeaderLink === "title" && href ? (
						<Link
							href={href}
							className="block truncate text-sm font-semibold tracking-tight text-foreground transition-colors hover:text-primary hover:underline hover:underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
						>
							{title}
						</Link>
					) : (
						<h2 className="truncate text-sm font-semibold tracking-tight">{title}</h2>
					)}
					{meta ? (
						<p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">{meta}</p>
					) : null}
				</div>
				{resolvedHeaderLink === "view-all" && href ? (
					<Link
						href={href}
						className="group inline-flex shrink-0 items-center gap-1 text-xs text-primary hover:underline hover:underline-offset-4"
					>
						View all
						<ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
					</Link>
				) : null}
			</header>
			{children}
		</section>
	)
})

export function PanelEmpty({ children }: { children: ReactNode }) {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 pt-4 pb-8 text-center text-xs text-muted-foreground">
			{children}
		</div>
	)
}