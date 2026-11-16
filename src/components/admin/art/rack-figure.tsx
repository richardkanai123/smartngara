import { RACK_STATUS, type RackStatus, TONE_VAR } from "@/components/admin/status"
import { cn } from "@/lib/utils"

export function RackFigure({
	status,
	className,
}: {
	status?: RackStatus
	className?: string
}) {
	const neutral = status === undefined
	const tone = neutral ? "var(--muted-foreground)" : TONE_VAR[RACK_STATUS[status].tone]
	const offline = status === "out-of-order" || status === "maintenance"

	return (
		<svg viewBox="0 0 64 64" fill="none" aria-hidden className={cn("block h-auto w-full", className)}>
			<rect x="10" y="8" width="44" height="48" rx="4" stroke={tone} strokeWidth="2.5" fill="transparent" />
			<rect
				x="14"
				y="16"
				width="36"
				height="8"
				rx="1.5"
				fill={tone}
				fillOpacity={offline ? 0.25 : 0.45}
			/>
			<rect
				x="14"
				y="28"
				width="36"
				height="8"
				rx="1.5"
				fill={tone}
				fillOpacity={offline ? 0.2 : 0.35}
			/>
			<rect
				x="14"
				y="40"
				width="36"
				height="8"
				rx="1.5"
				fill={tone}
				fillOpacity={offline ? 0.15 : 0.28}
			/>
		</svg>
	)
}