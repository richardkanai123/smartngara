import { IdentificationBadge, Moped } from "@phosphor-icons/react/dist/ssr"
import Image from "next/image"

import { cn } from "@/lib/utils"

import { type StatusTone, TONE_BG } from "../status"

export type PersonKind = "staff" | "courier"

/** Paths under /public. Staff is a transparent crop of public/staff.jpeg. */
export const PERSON_ART_SRC: Record<PersonKind, string | null> = {
	staff: "/staff.png",
	courier: "/courier.png",
}

const KIND_ICON = { staff: IdentificationBadge, courier: Moped } as const
const KIND_LABEL = { staff: "Staff", courier: "Courier" } as const

export function PersonFigure({
	kind,
	className,
}: {
	kind: PersonKind
	className?: string
}) {
	const src = PERSON_ART_SRC[kind]
	if (src) {
		return (
			<Image
				src={src}
				alt=""
				width={256}
				height={256}
				unoptimized={src.endsWith(".svg")}
				className={cn("block h-full w-full object-contain", className)}
			/>
		)
	}

	const Icon = KIND_ICON[kind]
	return (
		<div
			aria-hidden
			className={cn(
				"flex aspect-square w-full items-center justify-center border border-primary/20 bg-primary/10 text-primary",
				className,
			)}
		>
			<Icon className="size-1/2" weight="duotone" />
		</div>
	)
}

function initials(name: string) {
	return name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase() ?? "")
		.join("")
}

export function PersonAvatar({
	kind,
	name,
	tone,
	className,
}: {
	kind: PersonKind
	name: string
	tone: StatusTone
	className?: string
}) {
	const src = PERSON_ART_SRC[kind]
	return (
		<div className={cn("relative size-9 shrink-0", className)}>
			{src ? (
				<Image
					src={src}
					alt=""
					width={72}
					height={72}
					unoptimized={src.endsWith(".svg")}
					className="size-full border border-border bg-muted object-contain"
				/>
			) : (
				<div
					className="flex size-full items-center justify-center border border-border bg-muted text-[11px] font-semibold text-foreground"
					title={KIND_LABEL[kind]}
				>
					{initials(name) || "?"}
				</div>
			)}
			<span
				aria-hidden
				className={cn("absolute -right-0.5 -bottom-0.5 size-2.5 ring-2 ring-card", TONE_BG[tone])}
			/>
		</div>
	)
}
