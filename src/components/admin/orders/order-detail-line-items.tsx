import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { Separator } from "@/components/ui/separator"

import type { OrderDetailForAdmin } from "./types"

export function OrderDetailLineItems({ detail }: { detail: OrderDetailForAdmin }) {
	const itemCount = detail.items.reduce((sum, item) => sum + item.quantity, 0)

	return (
		<Panel title="Line items" meta={`${itemCount} item${itemCount === 1 ? "" : "s"}`}>
			{detail.items.length === 0 ? (
				<PanelEmpty>
					<p>No line items.</p>
				</PanelEmpty>
			) : (
				<ul className="flex flex-col px-4 pb-2">
					{detail.items.map((item, index) => (
						<li
							key={`${item.name}-${index}`}
							className="grid gap-1 border-t border-border py-3 first:border-t-0 sm:grid-cols-[minmax(0,1fr)_auto]"
						>
							<div className="min-w-0">
								<p className="text-xs font-semibold">{item.name}</p>
								{item.notes ? (
									<p className="text-[11px] text-muted-foreground">{item.notes}</p>
								) : null}
							</div>
							<p className="text-xs tabular-nums sm:text-right">Qty {item.quantity}</p>
						</li>
					))}
				</ul>
			)}
			{detail.instructions ? (
				<>
					<Separator />
					<div className="flex flex-col gap-1 px-4 py-4">
						<p className="text-[11px] font-medium text-muted-foreground">Counter notes</p>
						<p className="text-xs leading-relaxed text-foreground">{detail.instructions}</p>
					</div>
				</>
			) : null}
		</Panel>
	)
}