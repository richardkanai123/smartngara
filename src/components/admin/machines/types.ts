import type { api } from "@convex/_generated/api"
import type { FunctionReturnType } from "convex/server"

export type FleetMachineRow = NonNullable<
	FunctionReturnType<typeof api.lib.machines.listMachinesForAdmin>
>["machines"][number]