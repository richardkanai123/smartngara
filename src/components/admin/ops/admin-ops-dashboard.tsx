"use client"

import { api } from "@convex/_generated/api"
import {
	Bell,
	Cpu,
	Drop,
	Plus,
	ShoppingBag,
	SignOut,
	Truck,
	Waves,
} from "@phosphor-icons/react"
import { useQuery } from "convex/react"
import { motion, useReducedMotion } from "motion/react"
import dynamic from "next/dynamic"
import Image from "next/image"
import Link from "next/link"
import { useCallback, useDeferredValue, useMemo, useState } from "react"

import { AdminOpsSkeleton } from "@/components/admin/ops/admin-ops-skeleton"
import {
	MachineInspectorDialog,
	type InspectorMachine,
} from "@/components/admin/ops/machine-inspector-dialog"
import { OpsCourierFleetPanel } from "@/components/admin/ops/ops-courier-fleet-panel"
import { OpsFrame } from "@/components/admin/ops/ops-frame"
import { OpsOrderQueuePanel } from "@/components/admin/ops/ops-order-queue-panel"
import { OpsQuickCommands } from "@/components/admin/ops/ops-quick-commands"
import { OpsStaffAllocationPanel } from "@/components/admin/ops/ops-staff-allocation-panel"
import { OpsTelemetryCharts } from "@/components/admin/ops/ops-telemetry-charts"
import {
	OpsViewportToolbar,
	type CameraPreset,
	type FloorViewMode,
} from "@/components/admin/ops/ops-viewport-toolbar"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const ShopFloorScene = dynamic(
	() =>
		import("@/components/admin/ops/shop-floor-scene").then((m) => ({
			default: m.ShopFloorScene,
		})),
	{
		ssr: false,
		loading: () => (
			<div className="min-h-[360px] animate-pulse bg-muted/40 lg:min-h-[480px]" />
		),
	},
)

const ease = [0.32, 0.72, 0, 1] as const

function HeaderMetric({
	icon: Icon,
	label,
	value,
	tone = "text-foreground",
}: {
	icon: typeof Cpu
	label: string
	value: string
	tone?: string
}) {
	return (
		<div className="flex items-center gap-2.5 border-border pr-4 last:border-0 last:pr-0 xl:border-r">
			<div className="rounded-sm bg-muted p-1.5 text-primary">
				<Icon className="size-4" weight="duotone" />
			</div>
			<div>
				<p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
					{label}
				</p>
				<p className={cn("font-mono text-sm font-semibold tabular-nums", tone)}>
					{value}
				</p>
			</div>
		</div>
	)
}

export function AdminOpsDashboard() {
	const reduce = useReducedMotion()
	const overview = useQuery(api.lib.adminDashboard.getOpsOverview)
	const [query, setQuery] = useState("")
	const deferredQuery = useDeferredValue(query)
	const [cameraPreset, setCameraPreset] = useState<CameraPreset>("iso")
	const [viewMode, setViewMode] = useState<FloorViewMode>("normal")
	const [inspectorOpen, setInspectorOpen] = useState(false)
	const [inspectorMachine, setInspectorMachine] =
		useState<InspectorMachine | null>(null)

	const handleSelectMachine = useCallback((machine: InspectorMachine) => {
		setInspectorMachine(machine)
		setInspectorOpen(true)
	}, [])

	const filtered = useMemo(() => {
		if (!overview) return null
		const q = deferredQuery.trim().toLowerCase()
		if (!q) return overview

		const match = (s: string) => s.toLowerCase().includes(q)

		return {
			...overview,
			ongoingOrders: overview.ongoingOrders.filter((o) =>
				match(o.orderNumber),
			),
			readyOrders: overview.readyOrders.filter((o) => match(o.orderNumber)),
			staff: overview.staff.filter(
				(s) => match(s.name) || match(s.phone),
			),
			couriers: overview.couriers.filter(
				(c) => match(c.name) || match(c.vehicle),
			),
			machines: overview.machines.filter((m) => match(m.title)),
		}
	}, [overview, deferredQuery])

	if (overview === undefined) {
		return <AdminOpsSkeleton />
	}

	if (overview === null) {
		return (
			<div className="px-4 py-16 text-sm text-destructive">
				You do not have access to this page.
			</div>
		)
	}

	const data = filtered ?? overview
	const fleetTotal = data.machines.length
	const fleetConnected = data.machineCounts.working + data.machineCounts.idle
	const activeOrders =
		data.orderCounts.pending + data.orderCounts.processing

	return (
		<div className="relative min-h-[calc(100dvh-var(--app-header-space))] overflow-x-hidden bg-background text-foreground">
			<div
				className="pointer-events-none fixed inset-0 z-0 opacity-[0.28] dark:opacity-[0.18]"
				style={{
					backgroundImage:
						"radial-gradient(circle at 1px 1px, color-mix(in oklch, var(--foreground) 6%, transparent) 1px, transparent 0)",
					backgroundSize: "22px 22px",
				}}
				aria-hidden
			/>

			<div className="relative z-10 mx-auto flex w-full max-w-[1920px] flex-col gap-4 px-3 py-4 md:px-4 md:py-4">
				<motion.header
					className="sticky top-0 z-30 rounded-sm border border-border bg-card/90 px-3 py-2.5 shadow-sm backdrop-blur-md sm:px-4"
					initial={reduce ? false : { opacity: 0, y: -10 }}
					animate={reduce ? undefined : { opacity: 1, y: 0 }}
					transition={{ duration: 0.55, ease }}
				>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex items-center gap-3">
							<div
								className="flex size-10 items-center justify-center rounded-sm bg-primary text-primary-foreground shadow-sm"
							>
								<Waves className="size-6" weight="fill" />
							</div>
							<div>
								<div className="flex flex-wrap items-center gap-2">
									<h1 className="font-heading text-lg tracking-tight md:text-xl">
										Smart Ngara Ops
									</h1>
									<span
										className="rounded-sm border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[10px] text-primary"
									>
										3D floor
									</span>
								</div>
								<p className="text-[11px] text-muted-foreground">
									Spatial POS and operations control
								</p>
							</div>
						</div>

						<div
							className="hidden flex-1 flex-wrap items-center justify-center gap-4 rounded-sm border border-border bg-muted/40 px-4 py-1.5 xl:flex xl:max-w-3xl"
						>
							<HeaderMetric
								icon={Cpu}
								label="Active fleet"
								value={`${fleetConnected}/${fleetTotal || fleetConnected} connected`}
								tone="text-primary"
							/>
							<HeaderMetric
								icon={ShoppingBag}
								label="Pipeline"
								value={`${activeOrders} orders`}
							/>
							<HeaderMetric
								icon={Drop}
								label="Floor load"
								value={`${data.machineCounts.working} running`}
								tone="text-chart-2"
							/>
							<HeaderMetric
								icon={Truck}
								label="Dispatch"
								value={`${data.couriersActive} couriers`}
								tone="text-chart-4"
							/>
						</div>

						<div className="flex items-center gap-2">
							<Link
								href="/admin/invite"
								className={cn(
									buttonVariants({ size: "sm" }),
									"gap-1.5 active:scale-[0.98]",
								)}
							>
								<Plus className="size-4" weight="bold" />
								Invite
							</Link>
							<Button
								type="button"
								variant="outline"
								size="icon"
								className="active:scale-[0.98]"
								aria-label="Notifications"
							>
								<Bell className="size-4" weight="light" />
							</Button>
							<Link
								href="/"
								className={cn(
									buttonVariants({ variant: "outline", size: "icon" }),
									"active:scale-[0.98]",
								)}
								aria-label="Exit admin"
							>
								<SignOut className="size-4" weight="light" />
							</Link>
							<Image
								src="/rounded.png"
								alt=""
								width={32}
								height={32}
								className="hidden rounded-sm sm:block"
							/>
						</div>
					</div>
				</motion.header>

				<main className="grid grid-cols-1 gap-4 lg:grid-cols-12">
					<section className="flex flex-col gap-4 lg:col-span-3">
						<OpsOrderQueuePanel
							ongoing={data.ongoingOrders}
							ready={data.readyOrders}
							query={query}
							onQueryChange={setQuery}
						/>
						<OpsStaffAllocationPanel staff={data.staff} />
					</section>

					<section className="flex flex-col gap-4 lg:col-span-6">
						<motion.div
							initial={reduce ? false : { opacity: 0, scale: 0.99 }}
							animate={reduce ? undefined : { opacity: 1, scale: 1 }}
							transition={{ duration: 0.75, delay: 0.06, ease }}
						>
							<OpsFrame highlight className="flex flex-col overflow-hidden">
								<OpsViewportToolbar
									camera={cameraPreset}
									viewMode={viewMode}
									onCameraChange={setCameraPreset}
									onViewModeChange={setViewMode}
									liveLabel={`${data.machines.length} units`}
								/>
								<ShopFloorScene
									machines={data.machines}
									cameraPreset={cameraPreset}
									viewMode={viewMode}
									onSelectMachine={handleSelectMachine}
									flow={{
										pending: data.orderCounts.pending,
										processing: data.orderCounts.processing,
										readyForPickup: data.orderCounts.readyForPickup,
										onDelivery: data.orderCounts.onDelivery,
									}}
								/>
							</OpsFrame>
						</motion.div>

						<OpsTelemetryCharts
							workingMachines={data.machineCounts.working}
							processingOrders={data.orderCounts.processing}
							pendingOrders={data.orderCounts.pending}
							readyOrders={data.orderCounts.readyForPickup}
						/>
					</section>

					<section className="flex flex-col gap-4 lg:col-span-3">
						<OpsCourierFleetPanel
							couriers={data.couriers}
							activeCount={data.couriersActive}
						/>
						<OpsQuickCommands />
					</section>
				</main>

				<footer
					className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground"
				>
					<span>Smart Ngara operations</span>
					<span className="font-mono tabular-nums">
						{data.machineCounts.idle} idle, {data.machineCounts.working} running,{" "}
						{data.machineCounts.unavailable} offline
					</span>
				</footer>
			</div>

			<MachineInspectorDialog
				machine={inspectorMachine}
				open={inspectorOpen}
				onOpenChange={setInspectorOpen}
			/>
		</div>
	)
}
