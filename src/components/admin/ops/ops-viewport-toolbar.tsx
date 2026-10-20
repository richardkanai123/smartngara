"use client"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"

export type CameraPreset = "iso" | "top" | "washers" | "dryers"
export type FloorViewMode = "normal" | "heatmap"

const presets: { id: CameraPreset; label: string }[] = [
	{ id: "iso", label: "Isometric" },
	{ id: "washers", label: "Washers" },
	{ id: "dryers", label: "Dryers" },
	{ id: "top", label: "Blueprint" },
]

const viewModes: { id: FloorViewMode; label: string }[] = [
	{ id: "normal", label: "Standard" },
	{ id: "heatmap", label: "Status" },

]

export function OpsViewportToolbar({
	camera,
	viewMode,
	onCameraChange,
	onViewModeChange,
	liveLabel,
}: {
	camera: CameraPreset
	viewMode: FloorViewMode
	onCameraChange: (preset: CameraPreset) => void
	onViewModeChange: (mode: FloorViewMode) => void
	liveLabel?: string
}) {
	return (
		<div
			className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2"
		>
			<div className="flex min-w-0 items-center gap-2">
				<span className="relative flex size-2.5">
					<span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
					<span className="relative inline-flex size-2.5 rounded-full bg-primary" />
				</span>
				<span className="font-mono text-[10px] uppercase tracking-[0.12em] text-foreground">
					3D spatial floor
				</span>
				{liveLabel ? (
					<span className="truncate font-mono text-[10px] text-muted-foreground">
						{liveLabel}
					</span>
				) : null}
			</div>
			<div className="flex flex-wrap items-center gap-1">
				<span className="mr-1 hidden font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground sm:inline">
					Camera
				</span>
				{presets.map((p) => (
					<Button
						key={p.id}
						type="button"
						variant={camera === p.id ? "secondary" : "ghost"}
						size="sm"
						className={cn(
							"h-7 px-2 font-mono text-[10px] uppercase tracking-wide",
							camera === p.id && "ring-1 ring-border",
						)}
						onClick={() => onCameraChange(p.id)}
					>
						{p.label}
					</Button>
				))}
			</div>
			<div className="flex w-full flex-wrap items-center gap-1 sm:w-auto sm:justify-end">
				{viewModes.map((mode) => (
					<Button
						key={mode.id}
						type="button"
						variant={viewMode === mode.id ? "secondary" : "ghost"}
						size="sm"
						className={cn(
							"h-7 px-2 font-mono text-[10px]",
							viewMode === mode.id && "ring-1 ring-primary/40",
						)}
						onClick={() => onViewModeChange(mode.id)}
					>
						{mode.label}
					</Button>
				))}
			</div>
		</div>
	)
}
