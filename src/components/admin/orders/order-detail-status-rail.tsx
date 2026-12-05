"use client"

import { Check } from "@phosphor-icons/react"
import { Fragment, type CSSProperties } from "react"

import { ORDER_STATUS_LABEL, type OrderStatus } from "@/components/admin/status"
import { cn } from "@/lib/utils"

import type { OrderDetailForAdmin } from "./types"

const OPS_STEPS: { id: string; label: string; statuses: OrderStatus[] }[] = [
	{ id: "intake", label: "Intake", statuses: ["pending", "in-transit"] },
	{ id: "production", label: "Production", statuses: ["processing"] },
	{ id: "ready", label: "Ready", statuses: ["ready-for-pickup"] },
	{ id: "handoff", label: "Handoff", statuses: ["on-delivery", "delivered"] },
]

function stepState(
	status: OrderDetailForAdmin["status"],
	stepIndex: number,
): "complete" | "current" | "upcoming" {
	if (status === "cancelled") return "upcoming"
	if (status === "delivered") return "complete"

	const activeIndex = OPS_STEPS.findIndex((step) =>
		step.statuses.includes(status),
	)
	if (activeIndex < 0) return "upcoming"
	if (stepIndex < activeIndex) return "complete"
	if (stepIndex === activeIndex) return "current"
	return "upcoming"
}

function activeStepIndex(status: OrderDetailForAdmin["status"]) {
	if (status === "cancelled") return -1
	if (status === "delivered") return OPS_STEPS.length
	const activeIndex = OPS_STEPS.findIndex((step) => step.statuses.includes(status))
	return activeIndex < 0 ? 0 : activeIndex
}

function StepConnector({
	stepIndex,
	progressIndex,
}: {
	stepIndex: number
	progressIndex: number
}) {
	const filled = progressIndex >= stepIndex

	return (
		<li
			className="mt-3 hidden min-h-0 min-w-4 flex-1 list-none sm:flex sm:items-start"
			aria-hidden
		>
			<div className="relative h-px w-full bg-border">
				<div
					className={cn(
						"absolute inset-y-0 left-0 h-px origin-left bg-primary/45 transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
						filled ? "w-full" : "w-0",
					)}
				/>
			</div>
		</li>
	)
}

export function OrderDetailStatusRail({ status }: { status: OrderDetailForAdmin["status"] }) {
	if (status === "cancelled") {
		return (
			<p className="border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-xs leading-relaxed text-destructive">
				This order was cancelled.
			</p>
		)
	}

	const progressIndex = activeStepIndex(status)

	return (
		<nav aria-label="Order progress" className="min-w-0">
			<ol className="grid grid-cols-2 gap-x-3 gap-y-4 sm:flex sm:w-full sm:items-start sm:gap-0">
				{OPS_STEPS.map((step, index) => {
					const state = stepState(status, index)
					const isCurrent = state === "current"
					const stepLabel =
						isCurrent
							? `${step.label}: ${ORDER_STATUS_LABEL[status]}`
							: state === "complete"
								? `${step.label}, completed`
								: `${step.label}, upcoming`

					return (
						<Fragment key={step.id}>
							{index > 0 ? (
								<StepConnector stepIndex={index} progressIndex={progressIndex} />
							) : null}
							<li
								aria-current={isCurrent ? "step" : undefined}
								aria-label={stepLabel}
								className={cn(
									"flex min-w-0 gap-2.5",
									"sm:max-w-[7.5rem] sm:shrink-0 sm:flex-col sm:items-center sm:gap-2 sm:text-center",
									"motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-500 motion-safe:fill-mode-backwards motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:animate-none",
								)}
								style={
									{
										"--step-index": index,
										animationDelay: "calc(var(--step-index) * 70ms)",
									} as CSSProperties
								}
							>
								<span
									className={cn(
										"relative z-1 flex size-6 shrink-0 items-center justify-center border text-[10px] font-semibold tabular-nums transition-[background-color,border-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
										state === "complete" &&
										"border-primary bg-primary text-primary-foreground",
										state === "current" &&
										"border-primary bg-background text-primary motion-safe:shadow-[0_0_0_3px_color-mix(in_oklch,var(--primary)_12%,transparent)]",
										state === "upcoming" &&
										"border-border bg-muted/30 text-muted-foreground",
									)}
									aria-hidden
								>
									{state === "complete" ? (
										<Check className="size-3.5" weight="bold" />
									) : (
										index + 1
									)}
								</span>
								<div className="min-w-0 flex-1 pt-0.5 sm:flex-none sm:pt-0">
									<p
										className={cn(
											"truncate text-[11px] font-medium leading-tight sm:whitespace-normal",
											isCurrent ? "text-foreground" : "text-muted-foreground",
										)}
									>
										{step.label}
									</p>
									{isCurrent ? (
										<p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-muted-foreground sm:line-clamp-none">
											{ORDER_STATUS_LABEL[status]}
										</p>
									) : null}
								</div>
							</li>
						</Fragment>
					)
				})}
			</ol>
		</nav>
	)
}