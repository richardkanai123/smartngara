import { RACK_STATUS, type RackStatus, TONE_VAR } from "@/components/admin/status"
import { cn } from "@/lib/utils"

function decorativeBarOpacity(index: number, offline: boolean) {
	const levels = offline ? [0.25, 0.2, 0.15] : [0.45, 0.35, 0.28]
	return levels[index] ?? levels[levels.length - 1]
}

export function RackFigure({
	status,
	activeOrderCount = 0,
	maxOrders,
	className,
}: {
	status?: RackStatus
	activeOrderCount?: number
	maxOrders?: number
	className?: string
}) {
	const neutral = status === undefined
	const tone = neutral ? "var(--muted-foreground)" : TONE_VAR[RACK_STATUS[status].tone]
	const offline = status === "out-of-order" || status === "maintenance"
	const showCapacity = maxOrders !== undefined && maxOrders > 0
	const filled = showCapacity ? Math.min(Math.max(0, activeOrderCount), maxOrders) : 0

	const innerTop = 15
	const innerLeft = 14
	const innerWidth = 36
	const innerBottom = 51
	const gap = showCapacity && maxOrders > 4 ? 2 : 3
	const barHeight = showCapacity
		? (innerBottom - innerTop - gap * (maxOrders - 1)) / maxOrders
		: 8

	const bars = showCapacity
		? Array.from({ length: maxOrders }, (_, index) => {
			const y = innerTop + index * (barHeight + gap)
			const isFilled = index < filled
			return (
				<rect
					key={index}
					x={innerLeft}
					y={y}
					width={innerWidth}
					height={barHeight}
					rx={Math.min(1.5, barHeight / 2)}
					fill={tone}
					fillOpacity={
						isFilled ? (offline ? 0.35 : 0.55) : offline ? 0.08 : 0.12
					}
				/>
			)
		})
		: [16, 28, 40].map((y, index) => (
			<rect
				key={y}
				x={innerLeft}
				y={y}
				width={innerWidth}
				height={8}
				rx={1.5}
				fill={tone}
				fillOpacity={decorativeBarOpacity(index, offline)}
			/>
		))

	return (
		<svg viewBox="0 0 64 64" fill="none" aria-hidden className={cn("block h-auto w-full", className)}>
			<rect x="10" y="8" width="44" height="48" rx="4" stroke={tone} strokeWidth="2.5" fill="transparent" />
			{bars}
		</svg>
	)
}