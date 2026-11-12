import type { api } from "@convex/_generated/api"
import type { FunctionReturnType } from "convex/server"

export type OpsOverview = NonNullable<FunctionReturnType<typeof api.lib.adminDashboard.getOpsOverview>>
export type MachineRow = OpsOverview["machines"][number]
export type StaffRow = OpsOverview["staff"][number]
export type CourierRow = OpsOverview["couriers"][number]
export type ActivityRow = OpsOverview["recentActivity"][number]
