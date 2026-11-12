import { useId } from "react"

import { cn } from "@/lib/utils"

import { MACHINE_STATUS, type MachineStatus, TONE_VAR } from "../status"

function mix(color: string, amount: number, base: string) {
	return `color-mix(in srgb, ${color} ${amount}%, ${base})`
}

export function MachineFigure({
	status,
	className,
}: {
	status: MachineStatus
	className?: string
}) {
	const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "")
	const id = (name: string) => `${name}-${uid}`
	const tone = TONE_VAR[MACHINE_STATUS[status].tone]
	const down = status === "unavailable"

	const body = down
		? [mix(tone, 22, "#FFF6F5"), mix(tone, 62, "#D9C4C4"), mix(tone, 70, "#4A2C30")]
		: ["#F7FCFF", "#AFC4D8", "#526B86"]
	const glass = down ? ["#5B6778", "#2A3442", "#0B1220"] : ["#8DE3FF", "#1766B5", "#071D3A"]

	return (
		<svg
			viewBox="0 0 256 256"
			fill="none"
			aria-hidden
			className={cn("block h-auto w-full", down && "saturate-[0.85]", className)}
		>
			<defs>
				<linearGradient id={id("body")} x1="62" y1="28" x2="196" y2="229" gradientUnits="userSpaceOnUse">
					<stop style={{ stopColor: body[0] }} />
					<stop offset=".48" style={{ stopColor: body[1] }} />
					<stop offset="1" style={{ stopColor: body[2] }} />
				</linearGradient>
				<linearGradient id={id("side")} x1="180" y1="48" x2="214" y2="207" gradientUnits="userSpaceOnUse">
					<stop style={{ stopColor: down ? mix(tone, 40, "#F2DCDC") : "#D8E8F5" }} />
					<stop offset="1" style={{ stopColor: body[2] }} />
				</linearGradient>
				<linearGradient id={id("glass")} x1="82" y1="94" x2="174" y2="184" gradientUnits="userSpaceOnUse">
					<stop style={{ stopColor: glass[0] }} />
					<stop offset=".5" style={{ stopColor: glass[1] }} />
					<stop offset="1" style={{ stopColor: glass[2] }} />
				</linearGradient>
				<linearGradient id={id("rim")} x1="80" y1="91" x2="180" y2="190" gradientUnits="userSpaceOnUse">
					<stop style={{ stopColor: mix(tone, 70, "white") }} />
					<stop offset="1" style={{ stopColor: tone }} />
				</linearGradient>
				<filter id={id("shadow")} x="18" y="14" width="220" height="232">
					<feGaussianBlur stdDeviation="8" />
				</filter>
			</defs>
			<ellipse cx="128" cy="226" rx="75" ry="13" fill="#020817" opacity=".3" filter={`url(#${id("shadow")})`} />
			<path
				d="M64 31c0-8 6-14 14-14h96c8 0 14 6 14 14v185c0 8-6 14-14 14H78c-8 0-14-6-14-14V31Z"
				fill={`url(#${id("body")})`}
				stroke="#EAF7FF"
				strokeWidth="3"
			/>
			<path d="M188 31l22 12v174l-22 13V31Z" fill={`url(#${id("side")})`} stroke="#8DA9C1" strokeWidth="2" />
			<rect x="80" y="38" width="91" height="34" rx="7" fill="#526D89" />
			<rect x="88" y="45" width="38" height="20" rx="4" style={{ fill: down ? "#2A3442" : "#C5F4FF" }} />
			<circle cx="148" cy="55" r="7" style={{ fill: tone }} />
			<circle cx="164" cy="55" r="4" fill={down ? "#6C8298" : "#F9C66B"} />
			<circle cx="128" cy="139" r="53" fill="#405B76" stroke="#E8F5FF" strokeWidth="5" />
			<circle cx="128" cy="139" r="43" fill={`url(#${id("rim")})`} stroke="#E8F5FF" strokeOpacity=".7" strokeWidth="4" />
			<circle cx="128" cy="139" r="34" fill={`url(#${id("glass")})`} />
			<g
				style={{ transformOrigin: "128px 139px" }}
				className={cn(status === "working" && "motion-safe:animate-[spin_3.2s_linear_infinite]")}
			>
				<path
					d="M102 125c10-17 31-24 48-13 10 7 15 18 14 30-10-10-23-14-36-10-10 3-18 9-24 19-6-8-7-18-2-26Z"
					fill="#B8F0FF"
					opacity={down ? 0.15 : 0.55}
				/>
			</g>
			<path d="M79 205h98" stroke="#6C8298" strokeWidth="4" strokeLinecap="round" />
			<rect x="78" y="218" width="18" height="8" rx="3" fill="#40566E" />
			<rect x="166" y="218" width="18" height="8" rx="3" fill="#40566E" />
		</svg>
	)
}
