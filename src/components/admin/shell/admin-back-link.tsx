"use client"

import { ArrowLeft } from "@phosphor-icons/react"
import Link from "next/link"

export function AdminBackLink({
	href,
	label,
}: {
	href: string
	label: string
}) {
	return (
		<Link
			href={href}
			className="group inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors duration-150 ease-out hover:text-foreground"
		>
			<ArrowLeft className="size-3.5 transition-transform duration-150 ease-out group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0" />
			{label}
		</Link>
	)
}