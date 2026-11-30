"use client"

import { formatDistanceToNowStrict } from "date-fns"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

import { MachineStatusChip } from "@/components/admin/machine-status-chip"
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
	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-sm">
				{machine ? (
					<>
						<SheetHeader className="gap-1 border-b border-border px-4 py-3.5 pr-12">
							<SheetTitle className="font-mono text-base font-semibold leading-snug">{machine.title}</SheetTitle>
							{machine.description ? (
								<SheetDescription className="text-[11px] leading-snug text-muted-foreground">
									{machine.description}
								</SheetDescription>
							) : null}
							<MachineStatusChip status={machine.status} size="sm" className="mt-0.5" />
						</SheetHeader>

						<div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
							<dl className="divide-y divide-border border-y border-border text-xs">
								<div className="flex justify-between gap-4 py-3">
									<dt className="text-muted-foreground">Current order</dt>
									<dd className="font-medium tabular-nums">
										{machine.currentOrderId && machine.currentOrderNumber ? (
											<Link
												href={`/admin/orders/${machine.currentOrderId}`}
												className="text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
											>
												{machine.currentOrderNumber}
											</Link>
										) : (
											"None"
										)}
									</dd>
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
