"use client"

import { Button } from "@/components/ui/button"
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

export type InspectorMachine = {
	id: string
	title: string
	status: "idle" | "working" | "unavailable"
	currentOrderId?: string
}

function statusLabel(status: InspectorMachine["status"]) {
	switch (status) {
		case "working":
			return "Running"
		case "unavailable":
			return "Offline"
		default:
			return "Idle"
	}
}

function pseudoProgress(status: InspectorMachine["status"]) {
	switch (status) {
		case "working":
			return 62
		case "unavailable":
			return 8
		default:
			return 0
	}
}

export function MachineInspectorDialog({
	machine,
	open,
	onOpenChange,
}: {
	machine: InspectorMachine | null
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	if (!machine) return null

	const progress = pseudoProgress(machine.status)

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="right" className="w-full sm:max-w-md">
				<SheetHeader className="border-b border-border pb-4">
					<p
						className={cn(
							"inline-flex w-fit rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide",
							machine.status === "working" &&
								"border-primary/40 bg-primary/10 text-primary",
							machine.status === "unavailable" &&
								"border-destructive/40 bg-destructive/10 text-destructive",
							machine.status === "idle" &&
								"border-border bg-muted text-muted-foreground",
						)}
					>
						{statusLabel(machine.status)}
					</p>
					<SheetTitle className="text-lg">{machine.title}</SheetTitle>
					<SheetDescription>
						Floor node {machine.id.slice(0, 8)}. Controls are read-only until ops
						commands ship.
					</SheetDescription>
				</SheetHeader>

				<div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
					<div className="rounded-sm border border-border bg-muted/40 p-3">
						<div className="flex items-center justify-between text-xs">
							<span className="text-muted-foreground">Cycle</span>
							<span className="font-mono text-primary">
								{machine.status === "working" ? "Active program" : "Standby"}
							</span>
						</div>
						<div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
							<div
								className="h-full rounded-full bg-primary transition-[width]"
								style={{ width: `${progress}%` }}
							/>
						</div>
					</div>

					<dl className="grid grid-cols-2 gap-3 font-mono text-[11px]">
						<div className="rounded-sm border border-border bg-card p-3">
							<dt className="text-muted-foreground">RPM</dt>
							<dd className="mt-1 text-base font-semibold text-primary">
								{machine.status === "working" ? "1,120" : "0"}
							</dd>
						</div>
						<div className="rounded-sm border border-border bg-card p-3">
							<dt className="text-muted-foreground">Temperature</dt>
							<dd className="mt-1 text-base font-semibold text-chart-4">
								{machine.status === "working" ? "58 C" : "22 C"}
							</dd>
						</div>
						<div className="rounded-sm border border-border bg-card p-3">
							<dt className="text-muted-foreground">Power</dt>
							<dd className="mt-1 text-base font-semibold text-foreground">
								{machine.status === "working" ? "2.4 kW" : "0.1 kW"}
							</dd>
						</div>
						<div className="rounded-sm border border-border bg-card p-3">
							<dt className="text-muted-foreground">Water</dt>
							<dd className="mt-1 text-base font-semibold text-chart-2">
								{machine.status === "working" ? "14 L/min" : "0"}
							</dd>
						</div>
					</dl>

					<div className="space-y-2 rounded-sm border border-border bg-muted/30 p-3 text-xs">
						<div className="flex justify-between gap-4">
							<span className="text-muted-foreground">Order</span>
							<span className="font-mono text-primary">
								{machine.currentOrderId ?? "None"}
							</span>
						</div>
					</div>
				</div>

				<SheetFooter className="border-t border-border">
					<div className="grid w-full grid-cols-2 gap-2">
						<Button type="button" variant="outline" size="sm">
							Pause cycle
						</Button>
						<Button type="button" variant="outline" size="sm">
							Flush tank
						</Button>
					</div>
					<Button type="button" variant="destructive" className="w-full">
						Emergency stop
					</Button>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	)
}
