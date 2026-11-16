"use client"

import { memo } from "react"

import { StaffStatusChip } from "@/components/admin/staff-status-chip"
import { cn } from "@/lib/utils"

import { PersonAvatar } from "../art/person-art"
import { STAFF_STATUS } from "../status"
import type { StaffRosterMember } from "./types"

type StaffRosterRowProps = {
	member: StaffRosterMember
	selected?: boolean
	onSelect: (member: StaffRosterMember) => void
}

export const StaffRosterRow = memo(function StaffRosterRow({
	member,
	selected,
	onSelect,
}: StaffRosterRowProps) {
	const statusMeta = STAFF_STATUS[member.status]

	return (
		<li className="border-t border-border first:border-t-0">
			<button
				type="button"
				aria-current={selected ? "true" : undefined}
				aria-label={`${member.name}, ${statusMeta.label}`}
				onClick={() => onSelect(member)}
				className={cn(
					"grid w-full gap-3 px-4 py-4 text-left transition-colors duration-150 ease-out hover:bg-muted/50 focus-visible:bg-muted/50 focus-visible:outline-none active:scale-[0.995] motion-reduce:active:scale-100 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]",
					member.status === "suspended" && "bg-status-down/5",
					selected && "bg-muted/70 ring-2 ring-inset ring-ring",
				)}
			>
				<div className="flex min-w-0 items-start gap-3">
					<PersonAvatar kind="staff" name={member.name} tone={statusMeta.tone} />
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-medium">{member.name}</p>
						<p className="truncate text-[11px] text-muted-foreground">{member.email}</p>
						<p className="truncate text-[11px] text-muted-foreground tabular-nums">{member.phone}</p>
					</div>
				</div>

				<div className="flex flex-col gap-1 md:justify-center">
					{member.idNumber ? (
						<p className="text-[11px] text-muted-foreground tabular-nums">ID {member.idNumber}</p>
					) : member.onboardingComplete ? (
						<p className="text-[11px] text-muted-foreground">Onboarding complete</p>
					) : (
						<p className="text-[11px] text-muted-foreground">Onboarding pending</p>
					)}
					{member.openShift ? (
						<p className="text-[10px] font-medium text-primary">Shift open</p>
					) : null}
				</div>

				<div className="flex items-center md:justify-end">
					<StaffStatusChip status={member.status} size="sm" />
				</div>
			</button>
		</li>
	)
})