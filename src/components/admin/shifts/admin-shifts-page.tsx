"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { Clock } from "@phosphor-icons/react"
import { useMutation, useQuery } from "convex/react"
import { formatDistanceToNowStrict } from "date-fns"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { Button } from "@/components/ui/button"
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatShiftClock, formatShiftDuration } from "@/lib/format-shift-time"
import { cn } from "@/lib/utils"

type ShiftTab = "active" | "history"

function endReasonLabel(reason: string | null): string {
	if (reason === "admin") return "Ended by admin"
	if (reason === "logout") return "Staff sign-out"
	return "Closed"
}

function escapeCsvField(value: string): string {
	if (/[",\n]/.test(value)) {
		return `"${value.replaceAll('"', '""')}"`
	}
	return value
}

function downloadShiftHistoryCsv(
	rows: Array<{
		staffName: string
		startedAt: number
		endedAt: number | null
		endReason: string | null
	}>,
) {
	if (rows.length === 0) return

	const lines = [
		"Staff,Started,Ended,Duration,End reason",
		...rows.map((row) => {
			const ended = row.endedAt ?? 0
			const duration =
				row.endedAt != null ? formatShiftDuration(row.startedAt, row.endedAt) : ""
			return [
				escapeCsvField(row.staffName),
				escapeCsvField(formatShiftClock(row.startedAt)),
				row.endedAt != null ? escapeCsvField(formatShiftClock(row.endedAt)) : "",
				escapeCsvField(duration),
				escapeCsvField(endReasonLabel(row.endReason)),
			].join(",")
		}),
	]

	const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" })
	const url = URL.createObjectURL(blob)
	const anchor = document.createElement("a")
	anchor.href = url
	anchor.download = `shift-history-${new Date().toISOString().slice(0, 10)}.csv`
	anchor.click()
	URL.revokeObjectURL(url)
}

function ShiftsPageSkeleton() {
	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<AdminBackLink href="/admin/staff" label="Staff" />
			<Skeleton className="h-8 w-36" />
			<Skeleton className="h-10 w-56" />
			<Skeleton className="h-64 w-full" />
		</div>
	)
}

export function AdminShiftsPage() {
	const data = useQuery(api.lib.shifts.listShiftBoardForAdmin)
	const adminCloseShift = useMutation(api.lib.shifts.adminCloseShift)
	const [tab, setTab] = useState<ShiftTab>("active")
	const [shiftToClose, setShiftToClose] = useState<{
		id: Id<"staffShifts">
		staffName: string
	} | null>(null)
	const [closing, setClosing] = useState(false)

	const activeCount = data?.openCount ?? 0

	const historyMeta = useMemo(() => {
		if (!data) return undefined
		return `${data.closedShifts.length} shown`
	}, [data])

	async function handleCloseShift() {
		if (!shiftToClose || closing) return
		setClosing(true)
		try {
			await adminCloseShift({ shiftId: shiftToClose.id })
			toast.success(`${shiftToClose.staffName} marked off duty`)
			setShiftToClose(null)
		} catch (error) {
			const message = error instanceof Error ? error.message : "Could not end shift"
			toast.error(message)
		} finally {
			setClosing(false)
		}
	}

	if (data === undefined) {
		return <ShiftsPageSkeleton />
	}

	return (
		<div className="mx-auto w-full max-w-[1680px] space-y-4 p-4 md:p-6">
			<AdminBackLink href="/admin/staff" label="Staff" />

			<header className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<h1 className="font-heading text-xl tracking-tight text-foreground">Shifts</h1>
					<p className="mt-1 text-xs text-muted-foreground">
						{data.openCount} active · {data.onDuty} on duty in roster
					</p>
				</div>
				{tab === "history" && data.closedShifts.length > 0 ? (
					<Button
						type="button"
						variant="outline"
						className="h-9 px-4 text-xs transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100"
						onClick={() => downloadShiftHistoryCsv(data.closedShifts)}
					>
						Export CSV
					</Button>
				) : null}
			</header>

			<Tabs value={tab} onValueChange={(value) => setTab(value as ShiftTab)} className="gap-3">
				<TabsList variant="line" className="h-9 w-full justify-start sm:w-auto">
					<TabsTrigger value="active" className="text-xs">
						Active
						<span className="ml-1.5 tabular-nums text-muted-foreground">{activeCount}</span>
					</TabsTrigger>
					<TabsTrigger value="history" className="text-xs">
						History
					</TabsTrigger>
				</TabsList>
			</Tabs>

			{tab === "active" ? (
				<Panel title="On the clock" meta={activeCount > 0 ? `${activeCount} open` : undefined}>
					{data.openShifts.length === 0 ? (
						<PanelEmpty>
							<Clock className="size-8 text-muted-foreground/50" aria-hidden />
							<p>No one is clocked in right now.</p>
							<p className="text-[11px] text-muted-foreground">
								Shifts start when staff sign in after onboarding.
							</p>
						</PanelEmpty>
					) : (
						<ul className="flex flex-col">
							{data.openShifts.map((shift) => (
								<li
									key={shift.id}
									className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 first:border-t-0"
								>
									<div className="min-w-0">
										<p className="truncate text-xs font-semibold">{shift.staffName}</p>
										<p className="truncate text-[11px] text-muted-foreground">{shift.staffEmail}</p>
										<p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
											Since {formatShiftClock(shift.startedAt)}
										</p>
									</div>
									<div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
										<span className="inline-flex items-center gap-1.5 rounded-full border border-status-working/30 bg-status-working/10 px-2 py-0.5 text-[10px] font-medium text-foreground">
											<span aria-hidden className="size-1.5 rounded-full bg-status-working" />
											{formatDistanceToNowStrict(shift.startedAt, { addSuffix: false })}
										</span>
										<Button
											type="button"
											variant="outline"
											size="sm"
											className="h-8 transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100"
											onClick={() =>
												setShiftToClose({ id: shift.id, staffName: shift.staffName })
											}
										>
											End shift
										</Button>
									</div>
								</li>
							))}
						</ul>
					)}
				</Panel>
			) : (
				<Panel title="Shift history" meta={historyMeta}>
					{data.closedShifts.length === 0 ? (
						<PanelEmpty>
							<p>Closed shifts will appear here after staff sign out.</p>
						</PanelEmpty>
					) : (
						<ul className="flex flex-col px-4 pb-2">
							{data.closedShifts.map((shift) => (
								<li
									key={shift.id}
									className="flex flex-wrap items-start justify-between gap-3 border-t border-border py-2.5 first:border-t-0"
								>
									<div className="min-w-0">
										<p className="truncate text-xs font-medium">{shift.staffName}</p>
										<p className="text-[11px] text-muted-foreground tabular-nums">
											{formatShiftClock(shift.startedAt)}
											{shift.endedAt != null ? ` → ${formatShiftClock(shift.endedAt)}` : ""}
										</p>
										<p className="text-[11px] text-muted-foreground">{endReasonLabel(shift.endReason)}</p>
									</div>
									<div className="shrink-0 text-right text-[11px] text-muted-foreground">
										{shift.endedAt != null ? (
											<>
												<p className="font-medium text-foreground tabular-nums">
													{formatShiftDuration(shift.startedAt, shift.endedAt)}
												</p>
												<p>{formatDistanceToNowStrict(shift.endedAt, { addSuffix: true })}</p>
											</>
										) : null}
									</div>
								</li>
							))}
						</ul>
					)}
				</Panel>
			)}

			<Dialog open={shiftToClose !== null} onOpenChange={(open) => !open && !closing && setShiftToClose(null)}>
				<DialogContent showCloseButton={!closing}>
					<DialogHeader>
						<DialogTitle>End shift</DialogTitle>
						<DialogDescription>
							Clock out{" "}
							<span className="font-medium text-foreground">{shiftToClose?.staffName}</span>? They will
							be marked off duty. This does not sign them out of the app.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button type="button" variant="outline" disabled={closing} onClick={() => setShiftToClose(null)}>
							Cancel
						</Button>
						<Button
							type="button"
							variant="destructive"
							disabled={closing}
							className={cn(
								"transition-transform duration-150 ease-out active:scale-[0.98] motion-reduce:active:scale-100",
							)}
							onClick={() => void handleCloseShift()}
						>
							{closing ? (
								<>
									<Spinner data-icon="inline-start" />
									Ending…
								</>
							) : (
								"End shift"
							)}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	)
}