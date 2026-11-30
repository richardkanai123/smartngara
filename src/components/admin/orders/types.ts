import type { FunctionReturnType } from "convex/server"
import type { api } from "@convex/_generated/api"

export type CounterClientRow = FunctionReturnType<
	typeof api.lib.clients.searchClientsForCounter
>["clients"][number]

export type CounterSession = NonNullable<
	FunctionReturnType<typeof api.lib.clients.getCounterSession>
>

export type RecentCounterOrder = FunctionReturnType<
	typeof api.lib.orders.listRecentOrdersForCounter
>["orders"][number]

export type OrderDetailForAdmin = NonNullable<
	FunctionReturnType<typeof api.lib.orders.getOrderDetailForAdmin>
>

export type SelectedCounterClient = {
	id: CounterClientRow["id"]
	name: string
	phone: string | null
	email: string | null
	isWalkIn: boolean
	hasAccount: boolean
}