"use client"

import { formatDistanceToNowStrict } from "date-fns"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

import { MachineFigure } from "../art/machine-figure"
import { MACHINE_STATUS, TONE_BG, TONE_TEXT } from "../status"
import type { MachineRow } from "./types"

export function MachineSheet({
	machine,
	open,
	onOpenChange,
}: {
	machine: MachineRow | null
	open: boolean
	onOpenChange: (open: boolean) => void
}) {
	const meta = machine ? MACHINE_STATUS[machine.status] : null

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-sm">
				{machine && meta ? (
					<>
						<SheetHeader className="gap-1 border-b border-border p-5">
							<p className={cn("flex items-center gap-2 text-xs font-medium", TONE_TEXT[meta.tone])}>
								<span aria-hidden className={cn("size-2", TONE_BG[meta.tone])} />
								{meta.label}
							</p>
							<SheetTitle className="font-mono text-lg font-semibold">{machine.title}</SheetTitle>
							{machine.description ? (
								<SheetDescription className="text-xs">{machine.description}</SheetDescription>
							) : null}
						</SheetHeader>

						<div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
							<div className="mx-auto w-40">
								<MachineFigure status={machine.status} />
							</div>
							<dl className="divide-y divide-border border-y border-border text-xs">
								<div className="flex justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Current order</dt>
									<dd className="font-medium tabular-nums">{machine.currentOrderNumber ?? "None"}</dd>
								</div>
								<div className="flex justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Last status change</dt>
									<dd className="font-medium">
										{machine.updatedAt > 0
											? formatDistanceToNowStrict(machine.updatedAt, { addSuffix: true })
											: "Not recorded"}
									</dd>
								</div>
							</dl>
						</div>

						<SheetFooter className="border-t border-border p-5">
							<Link href="/admin/machines" className={cn(buttonVariants({ variant: "outline" }), "h-9 w-full")}>
								Open machines
							</Link>
						</SheetFooter>
					</>
				) : null}
			</SheetContent>
		</Sheet>
	)
}
