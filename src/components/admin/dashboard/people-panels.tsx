import Link from "next/link"

import { ADMIN_INVITE_PATH } from "@/components/admin/shell/admin-nav"
import { cn } from "@/lib/utils"

import { PersonAvatar, type PersonKind } from "../art/person-art"
import { COURIER_STATUS, STAFF_STATUS, type StatusTone, TONE_TEXT } from "../status"
import { Panel, PanelEmpty } from "./panel"
import type { CourierRow, StaffRow } from "./types"

const LIST_LIMIT = 5

type PersonRow = { id: string; name: string; detail?: string; label: string; tone: StatusTone; rank: number }

function PeopleList({ kind, rows }: { kind: PersonKind; rows: PersonRow[] }) {
	const visible = [...rows].sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name)).slice(0, LIST_LIMIT)

	return (
		<ul className="flex flex-col px-4 pb-2">
			{visible.map((row) => (
				<li key={row.id} className="flex items-center gap-3 border-t border-border py-2.5 first:border-t-0">
					<PersonAvatar kind={kind} name={row.name} tone={row.tone} />
					<div className="min-w-0 flex-1">
						<p className="truncate text-xs font-medium">{row.name}</p>
						{row.detail ? <p className="truncate text-[11px] text-muted-foreground">{row.detail}</p> : null}
					</div>
					<span className={cn("shrink-0 text-[11px] font-medium", TONE_TEXT[row.tone])}>{row.label}</span>
				</li>
			))}
		</ul>
	)
}

function EmptyInvite({ who, inviteHref }: { who: string; inviteHref: string }) {
	return (
		<PanelEmpty>
			<p>No {who} on the roster yet.</p>
			<Link href={inviteHref} className="text-primary hover:underline hover:underline-offset-4">
				Send an invite
			</Link>
		</PanelEmpty>
	)
}

export function StaffPanel({ staff }: { staff: StaffRow[] }) {
	const onDuty = staff.filter((s) => s.status === "on-duty").length
	const STAFF_RANK = {
		suspended: 0,
		"on-rest": 1,
		"on-duty": 2,
		"off-duty": 3,
	} as const
	const rows: PersonRow[] = staff.map((s) => ({
		id: s.id,
		name: s.name,
		label: STAFF_STATUS[s.status].label,
		tone: STAFF_STATUS[s.status].tone,
		rank: STAFF_RANK[s.status],
	}))

	return (
		<Panel title="Staff" meta={`${onDuty} of ${staff.length} on duty`} href="/admin/staff">
			{rows.length === 0 ? (
				<EmptyInvite who="staff" inviteHref={ADMIN_INVITE_PATH} />
			) : (
				<PeopleList kind="staff" rows={rows} />
			)}
		</Panel>
	)
}

const COURIER_RANK = { "on-delivery": 0, "in-transit": 1, available: 2, "off-duty": 3 } as const

export function CourierPanel({ couriers }: { couriers: CourierRow[] }) {
	const onRoute = couriers.filter((c) => c.status === "in-transit" || c.status === "on-delivery").length
	const rows: PersonRow[] = couriers.map((c) => ({
		id: c.id,
		name: c.name,
		detail: c.vehicle === "other" ? "Other vehicle" : c.vehicle[0].toUpperCase() + c.vehicle.slice(1),
		...COURIER_STATUS[c.status],
		rank: COURIER_RANK[c.status],
	}))

	return (
		<Panel title="Couriers" meta={`${onRoute} on route`} href="/admin/couriers">
			{rows.length === 0 ? (
				<EmptyInvite who="couriers" inviteHref={ADMIN_INVITE_PATH} />
			) : (
				<PeopleList kind="courier" rows={rows} />
			)}
		</Panel>
	)
}
