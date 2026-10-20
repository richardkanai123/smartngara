"use client"

import {
	Flask,
	Lightning,
	PlayCircle,
	SlidersHorizontal,
	Warning,
} from "@phosphor-icons/react"
import { toast } from "sonner"

import { OpsFrame } from "@/components/admin/ops/ops-frame"
import { cn } from "@/lib/utils"

const commands = [
	{
		id: "SYS-01",
		title: "Spin up idle washers",
		description: "Start queued eco cycles",
		icon: PlayCircle,
		tone: "text-primary",
		message: "Idle washer spin-up command sent.",
	},
	{
		id: "SYS-02",
		title: "Thermal dry boost",
		description: "Raise dryer setpoint",
		icon: Lightning,
		tone: "text-chart-4",
		message: "Dryer thermal boost staged.",
	},
	{
		id: "SYS-03",
		title: "Auto detergent dose",
		description: "Calibrate tank levels",
		icon: Flask,
		tone: "text-chart-2",
		message: "Dosing pump calibration queued.",
	},
	{
		id: "SYS-04",
		title: "Diagnostics scan",
		description: "Ping all floor nodes",
		icon: Warning,
		tone: "text-destructive",
		message: "IoT diagnostics scan started.",
	},
] as const

export function OpsQuickCommands() {
	return (
		<OpsFrame className="flex flex-col overflow-hidden">
			<header className="flex items-center gap-2 border-b border-border px-3 py-2.5 md:px-4">
				<SlidersHorizontal className="size-4 text-primary" weight="duotone" />
				<h2 className="text-sm font-medium tracking-tight">Quick overrides</h2>
			</header>

			<div className="grid grid-cols-2 gap-2 p-3 md:p-4">
				{commands.map((cmd) => (
					<button
						key={cmd.id}
						type="button"
						onClick={() => toast.success(cmd.message)}
						className={cn(
							"rounded-sm border border-border bg-muted/30 p-2.5 text-left transition",
							"hover:border-primary/35 hover:bg-muted/50 active:scale-[0.98]",
						)}
					>
						<div className="flex items-center justify-between">
							<cmd.icon className={cn("size-4", cmd.tone)} weight="duotone" />
							<span className="font-mono text-[9px] text-muted-foreground">
								{cmd.id}
							</span>
						</div>
						<p className="mt-1 text-xs font-medium text-foreground">{cmd.title}</p>
						<p className="text-[10px] text-muted-foreground">{cmd.description}</p>
					</button>
				))}
			</div>
		</OpsFrame>
	)
}
