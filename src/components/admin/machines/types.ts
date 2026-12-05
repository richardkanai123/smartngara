import type { api } from "@convex/_generated/api"
import type { FunctionReturnType } from "convex/server"

export type MachinesForAdmin = NonNullable<
	FunctionReturnType<typeof api.lib.machines.listMachinesForAdmin>
>

export type FleetMachineRow = MachinesForAdmin["machines"][number]

export type MachineFleetStatusCounts = MachinesForAdmin["counts"]