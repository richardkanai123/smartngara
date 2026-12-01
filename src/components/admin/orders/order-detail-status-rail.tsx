"use client"

import { Check } from "@phosphor-icons/react"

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

export function OrderDetailStatusRail({ status }: { status: OrderDetailForAdmin["status"] }) {
	if (status === "cancelled") {
		return (
			<p className="border border-border bg-destructive/5 px-3 py-2 text-xs text-destructive">
				This order was cancelled.
			</p>
		)
	}

	return (
		<nav aria-label="Order progress" className="min-w-0">
			<ol className="flex gap-1 overflow-x-auto pb-0.5 [-ms-overflow-style:none] scrollbar-none sm:gap-0 [&::-webkit-scrollbar]:hidden">
				{OPS_STEPS.map((step, index) => {
					const state = stepState(status, index)
					const isLast = index === OPS_STEPS.length - 1

					return (
						<li
							key={step.id}
							className={cn(
								"flex min-w-[5.5rem] flex-1 items-center gap-1 sm:min-w-0",
								!isLast && "sm:pr-1",
							)}
						>
							<div className="flex min-w-0 flex-1 flex-col gap-1.5">
								<div className="flex items-center gap-2">
									<span
										className={cn(
											"flex size-5 shrink-0 items-center justify-center border text-[10px] font-semibold tabular-nums transition-colors duration-150 ease-out",
											state === "complete" &&
											"border-primary bg-primary text-primary-foreground",
											state === "current" &&
											"border-primary bg-background text-primary",
											state === "upcoming" &&
											"border-border bg-muted/40 text-muted-foreground",
										)}
										aria-hidden
									>
										{state === "complete" ? (
											<Check className="size-3" weight="bold" />
										) : (
											index + 1
										)}
									</span>
									<span
										className={cn(
											"truncate text-[11px] font-medium",
											state === "current" ? "text-foreground" : "text-muted-foreground",
										)}
									>
										{step.label}
									</span>
								</div>
								{state === "current" ? (
									<p className="truncate pl-7 text-[10px] text-muted-foreground">
										{ORDER_STATUS_LABEL[status]}
									</p>
								) : (
									<span className="sr-only">{step.label}</span>
								)}
							</div>
							{!isLast ? (
								<div
									className={cn(
										"hidden h-px flex-1 sm:block",
										state === "complete" ? "bg-primary/50" : "bg-border",
									)}
									aria-hidden
								/>
							) : null}
						</li>
					)
				})}
			</ol>
		</nav>
	)
}