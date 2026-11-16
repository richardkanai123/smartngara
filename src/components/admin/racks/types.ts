import type { RackSize, RackStatus } from "@/components/admin/status"

export type FleetRackRow = {
	id: string
	label: string
	size: RackSize
	location: string
	status: RackStatus
	maxOrders: number
	isReserved: boolean
	activeOrderCount: number
	updatedAt: number
}