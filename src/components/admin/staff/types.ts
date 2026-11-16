import type { StaffStatus } from "@/components/admin/status"

export type StaffRosterMember = {
	id: string
	userId: string
	name: string
	email: string
	phone: string
	idNumber: string | null
	status: StaffStatus
	onboardingComplete: boolean
	createdAt: number
	updatedAt: number
	openShift: { id: string; startedAt: number } | null
}