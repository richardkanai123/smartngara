"use client"

import { motion, useReducedMotion } from "motion/react"
import { useId, useMemo } from "react"

import { cn } from "@/lib/utils"

type MachineNode = {
	id: string
	title: string
	status: "idle" | "working" | "unavailable"
}

const ease = [0.32, 0.72, 0, 1] as const

function statusTone(status: MachineNode["status"]) {
	switch (status) {
		case "working":
			return "border-primary bg-primary/10 text-foreground"
		case "unavailable":
			return "border-border bg-muted/50 text-muted-foreground"
		default:
			return "border-border bg-muted/30 text-foreground"
	}
}

export function FlowScene({
	machines,
	flow,
}: {
	machines: MachineNode[]
	flow: {
		pending: number
		processing: number
		readyForPickup: number
		onDelivery: number
	}
}) {
	const reduce = useReducedMotion()
	const gradId = useId().replace(/:/g, "")
	const displayMachines = useMemo(() => machines.slice(0, 6), [machines])
	const intakeLoad = flow.pending + flow.processing

	return (
		<div className="relative h-full min-h-[280px] w-full md:min-h-[360px]">
			<div
				className="pointer-events-none absolute left-1/2 top-[45%] h-[55%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-80"
				style={{
					background:
						"radial-gradient(ellipse at center, color-mix(in oklch, var(--primary) 14%, transparent) 0%, transparent 72%)",
				}}
				aria-hidden
			/>

			<div
				className="absolute inset-0 overflow-hidden"
				style={{ perspective: "1400px" }}
			>
				<motion.div
					className="relative mx-auto h-full w-full max-w-3xl origin-center"
					style={{ transformStyle: "preserve-3d" }}
					initial={reduce ? false : { rotateX: 14, rotateY: -22, rotateZ: 0 }}
					animate={
						reduce
							? undefined
							: {
								rotateX: [14, 12, 14],
								rotateY: [-22, -18, -22],
							}
					}
					transition={
						reduce
							? undefined
							: {
								duration: 18,
								repeat: Number.POSITIVE_INFINITY,
								ease: "easeInOut",
							}
					}
				>
					<div
						className="absolute left-1/2 top-[58%] h-[72%] w-[88%] -translate-x-1/2 -translate-y-1/2 border border-border bg-[repeating-linear-gradient(0deg,transparent,transparent_23px,color-mix(in_oklch,var(--foreground)_4%,transparent)_24px),repeating-linear-gradient(90deg,transparent,transparent_23px,color-mix(in_oklch,var(--foreground)_4%,transparent)_24px)]"
						style={{ transform: "rotateX(78deg) translateZ(-40px)" }}
					/>

					<StageNode
						label="Intake"
						sublabel={`${intakeLoad} queued`}
						className="left-[6%] top-[38%]"
						z={48}
						accent={intakeLoad > 0}
					/>
					<StageNode
						label="Ready"
						sublabel={`${flow.readyForPickup} rack`}
						className="right-[6%] top-[38%]"
						z={52}
						accent={flow.readyForPickup > 0}
					/>
					<StageNode
						label="Dispatch"
						sublabel={`${flow.onDelivery} out`}
						className="right-[18%] bottom-[8%]"
						z={36}
						accent={flow.onDelivery > 0}
					/>

					<div
						className="absolute left-1/2 top-[42%] grid w-[58%] -translate-x-1/2 gap-2 sm:grid-cols-3"
						style={{ transform: "translateZ(64px)" }}
					>
						{displayMachines.length === 0 ? (
							<div
								className="col-span-full border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground"
							>
								No machines registered
							</div>
						) : (
							displayMachines.map((machine, i) => (
								<motion.div
									key={machine.id}
									className={cn(
										"border px-2 py-3 text-[10px] font-medium tracking-tight",
										statusTone(machine.status),
									)}
									style={{
										transform: `translateZ(${20 + i * 8}px) rotateX(-78deg)`,
									}}
									animate={
										reduce || machine.status !== "working"
											? undefined
											: { opacity: [1, 0.72, 1] }
									}
									transition={{
										duration: 2.4,
										repeat: Number.POSITIVE_INFINITY,
									}}
								>
									<div className="truncate">{machine.title}</div>
									<div className="mt-1 font-mono text-[9px] uppercase text-muted-foreground">
										{machine.status}
									</div>
								</motion.div>
							))
						)}
					</div>
				</motion.div>
			</div>

			<motion.div
				className="pointer-events-none absolute inset-0"
				initial={reduce ? false : { opacity: 0 }}
				animate={reduce ? undefined : { opacity: 1 }}
				transition={{ duration: 0.9, ease }}
			>
				<svg
					className="h-full w-full text-foreground"
					viewBox="0 0 640 360"
					role="img"
					aria-labelledby={`${gradId}-title ${gradId}-desc`}
				>
					<title id={`${gradId}-title`}>Order flow through machines</title>
					<desc id={`${gradId}-desc`}>
						Orthogonal path from intake through the machine hub to ready rack and
						dispatch.
					</desc>
					<defs>
						<linearGradient
							id={`flow-grad-${gradId}`}
							x1="0%"
							y1="0%"
							x2="100%"
							y2="0%"
						>
							<stop
								offset="0%"
								stopColor="var(--muted-foreground)"
								stopOpacity="0.25"
							/>
							<stop offset="50%" stopColor="var(--primary)" stopOpacity="0.95" />
							<stop
								offset="100%"
								stopColor="var(--muted-foreground)"
								stopOpacity="0.3"
							/>
						</linearGradient>
					</defs>
					<path
						d="M 72 180 H 200 V 140 H 440 V 180 H 568"
						fill="none"
						stroke="var(--border)"
						strokeWidth="1.5"
					/>
					<motion.path
						d="M 72 180 H 200 V 140 H 440 V 180 H 568"
						fill="none"
						stroke={`url(#flow-grad-${gradId})`}
						strokeWidth="2"
						strokeDasharray="8 10"
						initial={reduce ? false : { pathLength: 0, opacity: 0.45 }}
						animate={
							reduce
								? { pathLength: 1, opacity: 0.55 }
								: {
									pathLength: 1,
									opacity: 1,
									strokeDashoffset: [0, -36],
								}
						}
						transition={
							reduce
								? undefined
								: {
									pathLength: { duration: 1.2, ease },
									strokeDashoffset: {
										duration: 2.8,
										repeat: Number.POSITIVE_INFINITY,
										ease: "linear",
									},
									opacity: { duration: 0.6 },
								}
						}
					/>
				</svg>
			</motion.div>

			<div
				className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-border/60 bg-card/80 px-3 py-2 backdrop-blur-[2px] supports-backdrop-filter:bg-card/70"
				aria-hidden
			>
				<LegendItem label="Intake" value={String(intakeLoad)} active={intakeLoad > 0} />
				<LegendItem
					label="Processing"
					value={String(flow.processing)}
					active={flow.processing > 0}
					focal
				/>
				<LegendItem
					label="Ready"
					value={String(flow.readyForPickup)}
					active={flow.readyForPickup > 0}
				/>
				<LegendItem
					label="Dispatch"
					value={String(flow.onDelivery)}
					active={flow.onDelivery > 0}
				/>
			</div>
		</div>
	)
}

function LegendItem({
	label,
	value,
	active,
	focal,
}: {
	label: string
	value: string
	active?: boolean
	focal?: boolean
}) {
	return (
		<div className="flex items-baseline gap-2 font-mono text-[9px] uppercase tracking-[0.12em]">
			<span
				className={cn(
					"text-muted-foreground",
					focal && active && "text-primary",
				)}
			>
				{label}
			</span>
			<span
				className={cn(
					"text-foreground tabular-nums",
					active && focal && "text-primary",
				)}
			>
				{value}
			</span>
		</div>
	)
}

function StageNode({
	label,
	sublabel,
	className,
	z,
	accent,
}: {
	label: string
	sublabel: string
	className?: string
	z: number
	accent?: boolean
}) {
	return (
		<div
			className={cn(
				"absolute w-[5.5rem] border px-2 py-2",
				accent
					? "border-primary bg-primary/10"
					: "border-border bg-card/90",
				className,
			)}
			style={{ transform: `translateZ(${z}px)` }}
		>
			<div className="text-[10px] font-medium tracking-tight text-foreground">
				{label}
			</div>
			<div className="mt-1 font-mono text-[8px] uppercase tracking-[0.1em] text-muted-foreground">
				{sublabel}
			</div>
		</div>
	)
}
