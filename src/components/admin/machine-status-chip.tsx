import { MACHINE_STATUS, TONE_BG, type MachineStatus } from "@/components/admin/status"
import { cn } from "@/lib/utils"

const CHIP_SURFACE: Record<MachineStatus, string> = {
	working: "border-status-working/30 bg-status-working/10",
	idle: "border-status-idle/30 bg-status-idle/10",
	unavailable: "border-status-down/30 bg-status-down/10",
}

const CHIP_SIZE = {
	default: {
		root: "h-6 min-h-6 gap-1.5 px-2.5 text-xs",
		dot: "size-1.5",
	},
	sm: {
		root: "h-5 min-h-5 gap-1 px-2 text-[10px]",
		dot: "size-1",
	},
} as const

export function MachineStatusChip({
	status,
	size = "default",
	className,
}: {
	status: MachineStatus
	size?: keyof typeof CHIP_SIZE
	className?: string
}) {
	const config = MACHINE_STATUS[status]
	const sizing = CHIP_SIZE[size]

	return (
		<span
			className={cn(
				"inline-flex w-fit items-center rounded-full border font-medium leading-none text-foreground",
				sizing.root,
				CHIP_SURFACE[status],
				className,
			)}
		>
			<span aria-hidden className={cn("shrink-0 rounded-full", sizing.dot, TONE_BG[config.tone])} />
			{config.label}
		</span>
	)
}