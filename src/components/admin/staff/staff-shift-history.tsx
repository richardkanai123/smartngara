"use client"

import { formatDistanceToNowStrict } from "date-fns"

import {
	formatShiftClock,
	formatShiftDuration,
} from "@/lib/format-shift-time"
import { cn } from "@/lib/utils"

import { STAFF_STATUS, TONE_TEXT } from "../status"

export type StaffShiftHistoryProps = {
	startedAt: number
	endedAt: number | null
	status: "on-duty" | "off-duty"
	openStartedAt: number | null
}

export function StaffShiftHistory({
	startedAt,
	endedAt,
	status,
	openStartedAt,
}: StaffShiftHistoryProps) {
	const tone = STAFF_STATUS[status].tone

	if (openStartedAt) {
		return (
			<div className="space-y-1 text-[11px] text-muted-foreground">
				<p className={cn("font-medium", TONE_TEXT[tone])}>
					Shift started {formatDistanceToNowStrict(openStartedAt, { addSuffix: true })}
				</p>
				<p className="tabular-nums">Since {formatShiftClock(openStartedAt)}</p>
			</div>
		)
	}

	if (endedAt) {
		return (
			<div className="space-y-1 text-[11px] text-muted-foreground">
				<p className="tabular-nums">
					Last shift · {formatShiftDuration(startedAt, endedAt)}
				</p>
				<p className="tabular-nums">
					{formatShiftClock(startedAt)} → {formatShiftClock(endedAt)}
				</p>
			</div>
		)
	}

	return <p className="text-[11px] text-muted-foreground">No shift history yet</p>
}
