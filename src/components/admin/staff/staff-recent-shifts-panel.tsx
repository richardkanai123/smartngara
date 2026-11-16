"use client"

import { formatDistanceToNowStrict } from "date-fns"
import { memo } from "react"

import { formatShiftClock, formatShiftDuration } from "@/lib/format-shift-time"

import { Panel, PanelEmpty } from "../dashboard/panel"
const RECENT_LIMIT = 12

export type StaffShiftRosterSlice = {
	name: string
	recentClosedShifts: Array<{
		id: string
		startedAt: number
		endedAt: number | null
	}>
}

type ClosedShiftRow = {
	id: string
	staffName: string
	startedAt: number
	endedAt: number
}

function collectRecentClosedShifts(roster: StaffShiftRosterSlice[]): ClosedShiftRow[] {
	const rows: ClosedShiftRow[] = []
	for (const member of roster) {
		for (const shift of member.recentClosedShifts) {
			if (shift.endedAt === null) continue
			rows.push({
				id: shift.id,
				staffName: member.name,
				startedAt: shift.startedAt,
				endedAt: shift.endedAt,
			})
		}
	}
	return rows
		.sort((a, b) => b.endedAt - a.endedAt)
		.slice(0, RECENT_LIMIT)
}

type StaffRecentShiftsPanelProps = {
	roster: StaffShiftRosterSlice[]
}

export const StaffRecentShiftsPanel = memo(function StaffRecentShiftsPanel({
	roster,
}: StaffRecentShiftsPanelProps) {
	const recent = collectRecentClosedShifts(roster)

	return (
		<Panel title="Recent shifts" meta={`Last ${recent.length}`}>
			{recent.length === 0 ? (
				<PanelEmpty>
					<p>Closed shifts will show here after staff log out.</p>
				</PanelEmpty>
			) : (
				<ul className="flex flex-col px-4 pb-2">
					{recent.map((row) => (
						<li
							key={row.id}
							className="flex items-start justify-between gap-3 border-t border-border py-2.5 first:border-t-0"
						>
							<div className="min-w-0">
								<p className="truncate text-xs font-medium">{row.staffName}</p>
								<p className="text-[11px] text-muted-foreground tabular-nums">
									{formatShiftClock(row.startedAt)} → {formatShiftClock(row.endedAt)}
								</p>
							</div>
							<div className="shrink-0 text-right text-[11px] text-muted-foreground">
								<p className="font-medium text-foreground tabular-nums">
									{formatShiftDuration(row.startedAt, row.endedAt)}
								</p>
								<p>{formatDistanceToNowStrict(row.endedAt, { addSuffix: true })}</p>
							</div>
						</li>
					))}
				</ul>
			)}
		</Panel>
	)
})
