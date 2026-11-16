import { format, formatDuration, intervalToDuration } from "date-fns"

export function formatShiftClock(timestamp: number): string {
	return format(timestamp, "d MMM yyyy, HH:mm")
}

export function formatShiftDuration(startedAt: number, endedAt: number): string {
	const duration = intervalToDuration({
		start: startedAt,
		end: endedAt,
	});
	return formatDuration(duration, { format: ["hours", "minutes"] }) || "< 1 min";
}
