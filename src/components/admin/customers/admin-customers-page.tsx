"use client"

import { api } from "@convex/_generated/api"
import type { Id } from "@convex/_generated/dataModel"
import { MagnifyingGlass, Plus } from "@phosphor-icons/react"
import { useQuery } from "convex/react"
import Link from "next/link"
import { useEffect, useId, useState } from "react"

import { AdminBackLink } from "@/components/admin/shell/admin-back-link"
import { CustomersTable } from "@/components/admin/customers/customers-table"
import { CustomerDetailSheet } from "@/components/admin/customers/customer-detail-sheet"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

export function AdminCustomersPage() {
	const searchId = useId()
	const [search, setSearch] = useState("")
	const [debouncedSearch, setDebouncedSearch] = useState("")
	const [selectedId, setSelectedId] = useState<Id<"clients"> | null>(null)
	const [sheetOpen, setSheetOpen] = useState(false)

	useEffect(() => {
		const timer = window.setTimeout(() => {
			setDebouncedSearch(search.trim())
		}, 280)
		return () => window.clearTimeout(timer)
	}, [search])

	const clients = useQuery(api.lib.clients.listClientsForAdmin, {
		search: debouncedSearch.length > 0 ? debouncedSearch : undefined,
	})

	const isLoading = clients === undefined
	const clientRows = clients?.clients ?? []

	function openClient(id: Id<"clients">) {
		setSelectedId(id)
		setSheetOpen(true)
	}

	function handleSheetOpenChange(open: boolean) {
		setSheetOpen(open)
		if (!open) {
			setSelectedId(null)
		}
	}

	return (
		<div className="relative min-h-screen w-full bg-background text-foreground">
			<div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-linear-to-b from-primary/4 to-transparent" />
			<main className="relative z-10 w-full px-4 py-6 md:px-6 md:py-8">
				<div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6">
					<header className="flex flex-wrap items-end justify-between gap-4">
						<div className="space-y-2">
							<AdminBackLink href="/admin/orders" label="Orders" />
							<div>
								<h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Customers</h1>
								<p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground md:text-sm">
									Browse clients, open a profile in the side panel, and jump to orders or start a counter
									sale.
								</p>
							</div>
						</div>
						<Button
							render={<Link href="/admin/orders/new" />}
							nativeButton={false}
							size="sm"
							className={cn("w-full shrink-0 active:scale-[0.97] sm:w-auto")}
						>
							<Plus aria-hidden />
							New counter order
						</Button>
					</header>

					<FieldGroup className="max-w-md">
						<Field>
							<FieldLabel htmlFor={searchId}>Search</FieldLabel>
							<InputGroup>
								<InputGroupAddon align="inline-start">
									<MagnifyingGlass aria-hidden />
								</InputGroupAddon>
								<InputGroupInput
									id={searchId}
									placeholder="Name, phone, or email"
									value={search}
									onChange={(event) => setSearch(event.target.value)}
								/>
							</InputGroup>
							<FieldDescription>Matches any part of name, phone, or email.</FieldDescription>
						</Field>
					</FieldGroup>

					{isLoading ? (
						<div
							className="flex min-h-[200px] items-center justify-center rounded-none border border-border bg-card/80 px-4 py-8"
							aria-busy="true"
							aria-label="Loading customers"
						>
							<Spinner className="size-6 text-muted-foreground" />
						</div>
					) : (
						<CustomersTable
							clients={clientRows}
							selectedId={selectedId}
							onSelect={openClient}
						/>
					)}
				</div>
			</main>

			<CustomerDetailSheet
				clientId={selectedId}
				open={sheetOpen}
				onOpenChange={handleSheetOpenChange}
			/>
		</div>
	)
}