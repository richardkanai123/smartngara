"use client"

import { UsersThree } from "@phosphor-icons/react"
import { toast } from "sonner"

import { OpsFrame } from "@/components/admin/ops/ops-frame"
import { Button } from "@/components/ui/button"

type StaffRow = {
	id: string
	name: string
	status: string
	phone: string
}

function initials(name: string) {
	return name
		.split(" ")
		.filter(Boolean)
		.slice(0, 2)
		.map((p) => p[0]?.toUpperCase() ?? "")
		.join("")
}

export function OpsStaffAllocationPanel({ staff }: { staff: StaffRow[] }) {
	return (
		<OpsFrame className="flex flex-col overflow-hidden">
			<header className="flex items-center justify-between gap-2 border-b border-border px-3 py-2.5 md:px-4">
				<div className="flex items-center gap-2">
					<UsersThree className="size-4 text-chart-3" weight="duotone" />
					<h2 className="text-sm font-medium tracking-tight">Staff allocation</h2>
				</div>
				<Button
					type="button"
					variant="outline"
					size="sm"
					className="h-7 font-mono text-[10px] active:scale-[0.98]"
					onClick={() =>
						toast.message("Auto-balance queued", {
							description: "Shift routing will apply when staffing rules ship.",
						})
					}
				>
					Auto-balance
				</Button>
			</header>

			<ul className="max-h-[290px] space-y-2 overflow-y-auto p-3 md:p-4">
				{staff.length === 0 ? (
					<li className="text-sm text-muted-foreground">No staff on record.</li>
				) : (
					staff.slice(0, 12).map((s) => (
						<li
							key={s.id}
							className="flex items-center justify-between gap-2 rounded-sm border border-border bg-muted/30 px-2.5 py-2"
						>
							<div className="flex min-w-0 items-center gap-2.5">
								<div
									className="flex size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-card font-mono text-[10px] font-bold text-chart-3"
								>
									{initials(s.name)}
								</div>
								<div className="min-w-0">
									<p className="truncate text-xs font-medium text-foreground">
										{s.name}
									</p>
									<p className="truncate font-mono text-[10px] text-muted-foreground">
										{s.phone}
									</p>
								</div>
							</div>
							<span className="shrink-0 font-mono text-[10px] uppercase text-primary">
								{s.status.replace("-", " ")}
							</span>
						</li>
					))
				)}
			</ul>
		</OpsFrame>
	)
}
