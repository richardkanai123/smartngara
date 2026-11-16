import {
	INVITE_STATUS,
	TONE_BG,
	type InviteStatus,
} from "@/components/admin/status"
import { cn } from "@/lib/utils"

const CHIP_SURFACE: Record<InviteStatus, string> = {
	pending: "border-status-idle/30 bg-status-idle/10",
	accepted: "border-status-working/30 bg-status-working/10",
	revoked: "border-destructive/25 bg-destructive/10",
	expired: "border-border bg-muted/60",
}

export function InviteStatusChip({ status }: { status: string }) {
	const known = status in INVITE_STATUS
	const inviteKey = known ? (status as InviteStatus) : "expired"
	const config = INVITE_STATUS[inviteKey]
	const destructive = config.variant === "destructive"
	const label = known ? config.label : status

	return (
		<span
			className={cn(
				"inline-flex h-6 min-h-6 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium leading-none text-foreground",
				CHIP_SURFACE[inviteKey],
			)}
		>
			<span
				aria-hidden
				className={cn(
					"size-1.5 shrink-0 rounded-full",
					destructive ? "bg-destructive" : TONE_BG[config.tone],
				)}
			/>
			{label}
		</span>
	)
}