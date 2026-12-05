import type { api } from "@convex/_generated/api"
import type { FunctionReturnType } from "convex/server"

export type DeliveriesOverview = FunctionReturnType<
	typeof api.lib.deliveries.getDeliveriesOverviewForAdmin
>

export type DeliveryStatusCounts = DeliveriesOverview["counts"]

export type DeliveriesTableRow = DeliveriesOverview["deliveries"][number]