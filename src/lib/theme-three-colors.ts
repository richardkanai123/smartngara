import * as THREE from "three"

export type ThemePalette = {
	background: THREE.Color
	card: THREE.Color
	floor: THREE.Color
	body: THREE.Color
	bodyDryer: THREE.Color
	primary: THREE.Color
	idle: THREE.Color
	destructive: THREE.Color
	border: THREE.Color
	muted: THREE.Color
	foreground: THREE.Color
}

let probe: HTMLDivElement | null = null

function getProbe(): HTMLDivElement {
	if (!probe) {
		probe = document.createElement("div")
		probe.setAttribute("aria-hidden", "true")
		probe.style.cssText =
			"position:fixed;visibility:hidden;pointer-events:none;width:0;height:0"
		document.documentElement.appendChild(probe)
	}
	return probe
}

/** Resolves any CSS color (oklch/lab/color-mix) to sRGB for THREE.Color. */
export function readCssColor(expression: string, fallback: string): THREE.Color {
	if (typeof document === "undefined") return new THREE.Color(fallback)

	const el = getProbe()
	el.style.color = ""
	el.style.backgroundColor = expression
	const resolved = getComputedStyle(el).backgroundColor

	if (!resolved || !resolved.startsWith("rgb")) {
		return new THREE.Color(fallback)
	}

	try {
		return new THREE.Color(resolved)
	} catch {
		return new THREE.Color(fallback)
	}
}

export function readThemePalette(): ThemePalette {
	const background = readCssColor("var(--background)", "#fafafa")
	const card = readCssColor("var(--card)", "#ffffff")
	const floor = readCssColor("var(--muted)", "#f4f4f5")
	const body = readCssColor(
		"color-mix(in oklch, var(--foreground) 7%, var(--card))",
		"#f0f0f0",
	)
	const bodyDryer = readCssColor(
		"color-mix(in oklch, var(--foreground) 11%, var(--card))",
		"#e8e8e8",
	)
	const primary = readCssColor("var(--primary)", "#3b82f6")
	const idle = readCssColor("var(--chart-2)", "#64748b")
	const destructive = readCssColor("var(--destructive)", "#ef4444")
	const border = readCssColor("var(--border)", "#e4e4e7")
	const muted = readCssColor("var(--muted)", "#f4f4f5")
	const foreground = readCssColor("var(--foreground)", "#18181b")

	return {
		background,
		card,
		floor,
		body,
		bodyDryer,
		primary,
		idle,
		destructive,
		border,
		muted,
		foreground,
	}
}

export function updateGridHelperColors(
	grid: THREE.GridHelper,
	primary: THREE.Color,
	border: THREE.Color,
) {
	const materials = grid.material
	const list = Array.isArray(materials) ? materials : [materials]
	if (list[0] && "color" in list[0]) {
		;(list[0] as THREE.LineBasicMaterial).color.copy(primary)
	}
	if (list[1] && "color" in list[1]) {
		;(list[1] as THREE.LineBasicMaterial).color.copy(border)
	}
}
