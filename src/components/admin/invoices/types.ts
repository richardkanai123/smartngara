import type { FunctionReturnType } from "convex/server"
import type { api } from "@convex/_generated/api"

export type InvoiceDetailForAdmin = NonNullable<
	FunctionReturnType<typeof api.lib.invoices.getInvoiceDetailForAdmin>
>