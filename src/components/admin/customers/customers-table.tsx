"use client"

import type { Id } from "@convex/_generated/dataModel"
import { UserCircle } from "@phosphor-icons/react"
import { formatDistanceToNowStrict } from "date-fns"

import { Panel, PanelEmpty } from "@/components/admin/dashboard/panel"
import { Badge } from "@/components/ui/badge"
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"

export type AdminCustomerRow = {
	id: Id<"clients">
	name: string
	phone: string | null
	email: string | null
	isWalkIn: boolean
	createdAt: number
}

type CustomersTableProps = {
	clients: AdminCustomerRow[]
	selectedId: Id<"clients"> | null
	onSelect: (id: Id<"clients">) => void
}

function EmptyCellValue() {
	return <span className="text-muted-foreground">None</span>
}

export function CustomersTable({ clients, selectedId, onSelect }: CustomersTableProps) {
	return (
		<Panel
			title="Directory"
			meta={
				clients.length === 0
					? "No clients yet"
					: `${clients.length} shown`
			}
		>
			{clients.length === 0 ? (
				<PanelEmpty>
					<UserCircle className="size-8 text-muted-foreground/80" aria-hidden />
					<p>No customers match this search.</p>
				</PanelEmpty>
			) : (
				<div className="overflow-x-auto">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Name</TableHead>
								<TableHead>Phone</TableHead>
								<TableHead>Email</TableHead>
								<TableHead>Type</TableHead>
								<TableHead className="text-right">Added</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{clients.map((client) => {
								const isSelected = selectedId === client.id
								return (
									<TableRow
										key={client.id}
										data-state={isSelected ? "selected" : undefined}
										aria-selected={isSelected}
										tabIndex={0}
										className={cn(
											"cursor-pointer transition-colors duration-150 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
											isSelected && "bg-muted/60",
										)}
										onClick={() => onSelect(client.id)}
										onKeyDown={(event) => {
											if (event.key === "Enter" || event.key === " ") {
												event.preventDefault()
												onSelect(client.id)
											}
										}}
									>
										<TableCell className="font-medium">{client.name}</TableCell>
										<TableCell className="text-muted-foreground">
											{client.phone ? client.phone : <EmptyCellValue />}
										</TableCell>
										<TableCell className="text-muted-foreground">
											{client.email ? client.email : <EmptyCellValue />}
										</TableCell>
										<TableCell>
											{client.isWalkIn ? (
												<Badge variant="secondary">Walk-in</Badge>
											) : (
												<Badge variant="outline">Registered</Badge>
											)}
										</TableCell>
										<TableCell className="text-right text-muted-foreground tabular-nums">
											{formatDistanceToNowStrict(client.createdAt, { addSuffix: true })}
										</TableCell>
									</TableRow>
								)
							})}
						</TableBody>
					</Table>
				</div>
			)}
		</Panel>
	)
}