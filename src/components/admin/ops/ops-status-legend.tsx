import { cn } from "@/lib/utils"

const items = [
	{ key: "working", label: "Running", className: "bg-primary" },
	{ key: "idle", label: "Idle / ready", className: "bg-chart-2" },
	{
		key: "unavailable",
		label: "Offline",
		className: "bg-destructive",
	},
] as const

export function OpsStatusLegend({ className }: { className?: string }) {
	return (
		<div
			className={cn(
				"flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground",
				className,
			)}
		>
			{items.map((item) => (
				<div key={item.key} className="flex items-center gap-1.5">
					<span
						className={cn("size-2 shrink-0", item.className)}
						aria-hidden
					/>
					<span>{item.label}</span>
				</div>
			))}
		</div>
	)
}
