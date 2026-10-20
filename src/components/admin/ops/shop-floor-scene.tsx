"use client"

import { useReducedMotion } from "motion/react"
import { useEffect, useRef } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"

import type { CameraPreset, FloorViewMode } from "@/components/admin/ops/ops-viewport-toolbar"
import { OpsStatusLegend } from "@/components/admin/ops/ops-status-legend"
import type { InspectorMachine } from "@/components/admin/ops/machine-inspector-dialog"
import { cn } from "@/lib/utils"

type MachineNode = InspectorMachine

const CAMERA_PRESETS: Record<
	CameraPreset,
	{ position: THREE.Vector3; target: THREE.Vector3 }
> = {
	iso: {
		position: new THREE.Vector3(24, 22, 28),
		target: new THREE.Vector3(0, 0, 0),
	},
	top: {
		position: new THREE.Vector3(0, 36, 0.1),
		target: new THREE.Vector3(0, 0, 0),
	},
	washers: {
		position: new THREE.Vector3(-11, 10, 14),
		target: new THREE.Vector3(-6, 0, 0),
	},
	dryers: {
		position: new THREE.Vector3(1, 10, 14),
		target: new THREE.Vector3(4, 0, 0),
	},
}

let themeColorProbe: HTMLDivElement | null = null

/** Resolves shadcn oklch/lab CSS variables to sRGB for THREE.Color. */
function readThemeColor(cssVar: string, fallback: string) {
	if (typeof document === "undefined") return new THREE.Color(fallback)

	const varName = cssVar.startsWith("--") ? cssVar : `--${cssVar}`

	if (!themeColorProbe) {
		themeColorProbe = document.createElement("div")
		themeColorProbe.setAttribute("aria-hidden", "true")
		themeColorProbe.style.cssText =
			"position:fixed;visibility:hidden;pointer-events:none;width:0;height:0"
		document.documentElement.appendChild(themeColorProbe)
	}

	themeColorProbe.style.color = `var(${varName})`
	const resolved = getComputedStyle(themeColorProbe).color

	if (!resolved || !resolved.startsWith("rgb")) {
		return new THREE.Color(fallback)
	}

	try {
		return new THREE.Color(resolved)
	} catch {
		return new THREE.Color(fallback)
	}
}

function statusAccent(
	status: MachineNode["status"],
	primary: THREE.Color,
	idle: THREE.Color,
	destructive: THREE.Color,
) {
	switch (status) {
		case "working":
			return primary.clone()
		case "unavailable":
			return destructive.clone()
		default:
			return idle.clone()
	}
}

function isDryerMachine(machine: MachineNode) {
	return machine.title.toLowerCase().includes("dry")
}

type MachineGroup = THREE.Group & {
	userData: {
		machine: MachineNode
		bodyMat: THREE.MeshStandardMaterial
		drumMat?: THREE.MeshPhysicalMaterial
		stripMat?: THREE.MeshBasicMaterial
		laundryCluster?: THREE.Group
		ledLight?: THREE.PointLight
		baseColor: THREE.Color
		accent: THREE.Color
	}
}

export function ShopFloorScene({
	machines,
	flow,
	cameraPreset,
	viewMode,
	onSelectMachine,
	className,
}: {
	machines: MachineNode[]
	flow: {
		pending: number
		processing: number
		readyForPickup: number
		onDelivery: number
	}
	cameraPreset: CameraPreset
	viewMode: FloorViewMode
	onSelectMachine: (machine: MachineNode) => void
	className?: string
}) {
	const reduce = useReducedMotion()
	const containerRef = useRef<HTMLDivElement>(null)
	const labelsLayerRef = useRef<HTMLDivElement>(null)

	const sceneRef = useRef<{
		renderer: THREE.WebGLRenderer
		camera: THREE.PerspectiveCamera
		controls: OrbitControls
		machineGroups: MachineGroup[]
		primary: THREE.Color
		idle: THREE.Color
		destructive: THREE.Color
		card: THREE.Color
		cancelTick: () => void
	} | null>(null)

	useEffect(() => {
		const container = containerRef.current
		const labelsLayer = labelsLayerRef.current
		if (!container || !labelsLayer) return

		const width = container.clientWidth
		const height = container.clientHeight

		const primary = readThemeColor("--primary", "#3b82f6")
		const idle = readThemeColor("--chart-2", "#64748b")
		const destructive = readThemeColor("--destructive", "#ef4444")
		const background = readThemeColor("--background", "#0f172a")
		const card = readThemeColor("--card", "#1e293b")
		const border = readThemeColor("--border", "#334155")

		const scene = new THREE.Scene()
		scene.background = background
		scene.fog = new THREE.FogExp2(background.getHex(), 0.018)

		const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000)
		camera.position.copy(CAMERA_PRESETS.iso.position)

		const renderer = new THREE.WebGLRenderer({
			antialias: true,
			powerPreference: "high-performance",
		})
		renderer.setSize(width, height)
		renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
		renderer.shadowMap.enabled = true
		renderer.shadowMap.type = THREE.PCFShadowMap
		container.appendChild(renderer.domElement)

		const controls = new OrbitControls(camera, renderer.domElement)
		controls.enableDamping = true
		controls.dampingFactor = 0.05
		controls.maxPolarAngle = Math.PI / 2 - 0.02
		controls.minDistance = 8
		controls.maxDistance = 55
		controls.target.copy(CAMERA_PRESETS.iso.target)

		scene.add(new THREE.AmbientLight(0xffffff, 0.65))
		const dir = new THREE.DirectionalLight(0xffffff, 1.2)
		dir.position.set(15, 28, 15)
		dir.castShadow = true
		scene.add(dir)

		const spotA = new THREE.SpotLight(primary.getHex(), 3, 45, Math.PI / 4, 0.5)
		spotA.position.set(-12, 20, -10)
		scene.add(spotA)
		const spotB = new THREE.SpotLight(idle.getHex(), 2.2, 45, Math.PI / 4, 0.5)
		spotB.position.set(12, 20, -10)
		scene.add(spotB)

		const floor = new THREE.Mesh(
			new THREE.PlaneGeometry(38, 30),
			new THREE.MeshStandardMaterial({
				color: card,
				roughness: 0.2,
				metalness: 0.55,
			}),
		)
		floor.rotation.x = -Math.PI / 2
		floor.receiveShadow = true
		scene.add(floor)

		const grid = new THREE.GridHelper(38, 38, primary.getHex(), border.getHex())
		grid.position.y = 0.01
		;(grid.material as THREE.Material).opacity = 0.4
		;(grid.material as THREE.Material).transparent = true
		scene.add(grid)

		const machineGroups: MachineGroup[] = []
		const washers = machines.filter((m) => !isDryerMachine(m))
		const dryers = machines.filter((m) => isDryerMachine(m))

		washers.slice(0, 8).forEach((machine, i) => {
			const group = createWasherModel(
				machine,
				-11,
				-10 + i * 4.2,
				primary,
				idle,
				destructive,
				card,
			)
			scene.add(group)
			machineGroups.push(group)
		})

		dryers.slice(0, 8).forEach((machine, i) => {
			const group = createDryerModel(
				machine,
				1,
				-10 + i * 4.2,
				primary,
				idle,
				destructive,
				card,
			)
			scene.add(group)
			machineGroups.push(group)
		})

		if (machineGroups.length === 0) {
			machines.slice(0, 12).forEach((machine, i) => {
				const group = createWasherModel(
					machine,
					-11 + (i % 2) * 12,
					-10 + Math.floor(i / 2) * 4.2,
					primary,
					idle,
					destructive,
					card,
				)
				scene.add(group)
				machineGroups.push(group)
			})
		}

		const badgeMap = new Map<string, HTMLDivElement>()
		for (const g of machineGroups) {
			const id = g.userData.machine.id
			const el = document.createElement("div")
			el.className =
				"pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-sm border border-border bg-popover/95 px-2 py-0.5 font-mono text-[10px] text-popover-foreground shadow-sm backdrop-blur-sm"
			labelsLayer.appendChild(el)
			badgeMap.set(id, el)
		}

		const raycaster = new THREE.Raycaster()
		const pointer = new THREE.Vector2()
		const vec = new THREE.Vector3()

		const focusCameraOn = (group: MachineGroup) => {
			const target = group.position.clone()
			camera.position.set(target.x + 8, target.y + 7, target.z + 10)
			controls.target.copy(target)
			controls.update()
		}

		const onPointerMove = (event: PointerEvent) => {
			const rect = renderer.domElement.getBoundingClientRect()
			pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
			pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
			raycaster.setFromCamera(pointer, camera)
			const hits = raycaster.intersectObjects(machineGroups, true)
			renderer.domElement.style.cursor =
				hits.length > 0 ? "pointer" : "grab"
		}

		const onPointerDown = (event: PointerEvent) => {
			const rect = renderer.domElement.getBoundingClientRect()
			pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
			pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
			raycaster.setFromCamera(pointer, camera)
			const hits = raycaster.intersectObjects(machineGroups, true)
			if (hits.length > 0) {
				const mg = findMachineGroup(hits[0].object)
				if (mg?.userData?.machine) {
					focusCameraOn(mg)
					onSelectMachine(mg.userData.machine)
				}
			}
		}

		renderer.domElement.addEventListener("pointermove", onPointerMove)
		renderer.domElement.addEventListener("pointerdown", onPointerDown)

		const animStart = performance.now()
		let raf = 0
		let stopped = false

		const tick = () => {
			if (stopped) return
			raf = requestAnimationFrame(tick)
			const t = (performance.now() - animStart) / 1000

			if (!reduce) {
				for (const g of machineGroups) {
					const m = g.userData.machine
					if (m.status === "working" && g.userData.laundryCluster) {
						g.userData.laundryCluster.rotation.z += 0.09
					}
					if (m.status === "unavailable" && g.userData.ledLight) {
						g.userData.ledLight.intensity = Math.sin(t * 8) * 1.2 + 1.8
					}
				}
			}

			for (const g of machineGroups) {
				const data = g.userData.machine
				const badge = badgeMap.get(data.id)
				if (!badge) continue

				g.getWorldPosition(vec)
				vec.y += 3.8
				vec.project(camera)

				const hw = renderer.domElement.clientWidth / 2
				const hh = renderer.domElement.clientHeight / 2
				const x = vec.x * hw + hw
				const y = -vec.y * hh + hh

				if (vec.z > 1) {
					badge.style.opacity = "0"
				} else {
					badge.style.opacity = "1"
					badge.style.left = `${x}px`
					badge.style.top = `${y}px`
					const dot =
						data.status === "working"
							? "bg-primary"
							: data.status === "unavailable"
								? "bg-destructive"
								: "bg-chart-2"
					badge.innerHTML = `<span class="inline-flex items-center gap-1.5"><span class="size-1.5 rounded-full ${dot}"></span><strong>${data.title}</strong></span>`
				}
			}

			controls.update()
			renderer.render(scene, camera)
		}
		tick()

		const ro = new ResizeObserver(() => {
			const w = container.clientWidth
			const h = container.clientHeight
			camera.aspect = w / h
			camera.updateProjectionMatrix()
			renderer.setSize(w, h)
		})
		ro.observe(container)

		const cancelTick = () => {
			stopped = true
			cancelAnimationFrame(raf)
		}

		sceneRef.current = {
			renderer,
			camera,
			controls,
			machineGroups,
			primary,
			idle,
			destructive,
			card,
			cancelTick,
		}

		return () => {
			cancelTick()
			ro.disconnect()
			renderer.domElement.removeEventListener("pointermove", onPointerMove)
			renderer.domElement.removeEventListener("pointerdown", onPointerDown)
			controls.dispose()
			renderer.dispose()
			container.removeChild(renderer.domElement)
			labelsLayer.replaceChildren()
			sceneRef.current = null
		}
	}, [machines, onSelectMachine, reduce])

	useEffect(() => {
		const ctx = sceneRef.current
		if (!ctx) return
		const preset = CAMERA_PRESETS[cameraPreset]
		ctx.camera.position.copy(preset.position)
		ctx.controls.target.copy(preset.target)
		ctx.controls.update()
	}, [cameraPreset])

	useEffect(() => {
		const ctx = sceneRef.current
		if (!ctx) return
		for (const g of ctx.machineGroups) {
			const mat = g.userData.bodyMat
			const accent = statusAccent(
				g.userData.machine.status,
				ctx.primary,
				ctx.idle,
				ctx.destructive,
			)
			g.userData.accent = accent
			if (g.userData.drumMat) g.userData.drumMat.color.copy(accent)
			if (g.userData.stripMat) g.userData.stripMat.color.copy(accent)
			if (g.userData.ledLight) g.userData.ledLight.color.copy(accent)

			if (viewMode === "xray") {
				mat.wireframe = true
				mat.transparent = true
				mat.opacity = 0.5
				mat.color.copy(ctx.idle)
			} else if (viewMode === "heatmap") {
				mat.wireframe = false
				mat.transparent = false
				mat.opacity = 1
				mat.color.copy(accent)
			} else {
				mat.wireframe = false
				mat.transparent = false
				mat.opacity = 1
				mat.color.copy(g.userData.baseColor)
			}
		}
	}, [viewMode, machines])

	const intake = flow.pending + flow.processing

	return (
		<div className={cn("relative flex min-h-[400px] flex-col lg:min-h-[480px]", className)}>
			<div className="relative min-h-[360px] flex-1">
				<div
					ref={containerRef}
					className="absolute inset-0 cursor-grab active:cursor-grabbing"
				/>
				<div ref={labelsLayerRef} className="pointer-events-none absolute inset-0" />
				<div className="absolute bottom-3 left-3 z-20 rounded-sm border border-border bg-card/90 p-2 backdrop-blur-sm">
					<OpsStatusLegend />
				</div>
			</div>
			<div
				className="flex flex-wrap items-center justify-end gap-3 border-t border-border bg-muted/30 px-3 py-2 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground"
			>
				<span>Intake {intake}</span>
				<span className="text-primary">Proc {flow.processing}</span>
				<span>Ready {flow.readyForPickup}</span>
				<span>Out {flow.onDelivery}</span>
			</div>
		</div>
	)
}

function createWasherModel(
	machine: MachineNode,
	x: number,
	z: number,
	primary: THREE.Color,
	idle: THREE.Color,
	destructive: THREE.Color,
	card: THREE.Color,
): MachineGroup {
	const group = new THREE.Group() as MachineGroup
	group.position.set(x, 0, z)

	const accent = statusAccent(machine.status, primary, idle, destructive)
	const baseColor = card.clone()

	const bodyMat = new THREE.MeshStandardMaterial({
		color: baseColor.clone(),
		metalness: 0.9,
		roughness: 0.22,
	})
	const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 2.6), bodyMat)
	body.position.y = 1.7
	body.castShadow = true
	body.receiveShadow = true
	group.add(body)

	const drumMat = new THREE.MeshPhysicalMaterial({
		color: accent.clone(),
		transmission: 0.65,
		transparent: true,
		roughness: 0.1,
	})
	const drum = new THREE.Mesh(
		new THREE.CylinderGeometry(0.9, 0.9, 0.35, 32),
		drumMat,
	)
	drum.rotation.x = Math.PI / 2
	drum.position.set(0, 1.7, 1.2)
	group.add(drum)

	const laundryCluster = new THREE.Group()
	laundryCluster.position.set(0, 1.7, 1.1)
	const clothGeo = new THREE.DodecahedronGeometry(0.32, 0)
	const cloth1 = new THREE.Mesh(
		clothGeo,
		new THREE.MeshStandardMaterial({ color: primary.getHex() }),
	)
	cloth1.position.set(-0.2, 0.1, 0)
	const cloth2 = new THREE.Mesh(
		clothGeo,
		new THREE.MeshStandardMaterial({ color: idle.getHex() }),
	)
	cloth2.position.set(0.2, -0.1, 0)
	laundryCluster.add(cloth1, cloth2)
	group.add(laundryCluster)

	const stripMat = new THREE.MeshBasicMaterial({ color: accent.getHex() })
	const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.1), stripMat)
	strip.position.set(0, 3.2, 1.26)
	group.add(strip)

	const ledLight = new THREE.PointLight(accent.getHex(), 1.4, 6)
	ledLight.position.set(0, 3.6, 0)
	group.add(ledLight)

	group.userData = {
		machine,
		bodyMat,
		drumMat,
		stripMat,
		laundryCluster,
		ledLight,
		baseColor,
		accent,
	}
	return group
}

function createDryerModel(
	machine: MachineNode,
	x: number,
	z: number,
	primary: THREE.Color,
	idle: THREE.Color,
	destructive: THREE.Color,
	card: THREE.Color,
): MachineGroup {
	const group = new THREE.Group() as MachineGroup
	group.position.set(x, 0, z)

	const accent = statusAccent(machine.status, primary, idle, destructive)
	const baseColor = card.clone().multiplyScalar(0.85)

	const bodyMat = new THREE.MeshStandardMaterial({
		color: baseColor.clone(),
		metalness: 0.82,
		roughness: 0.28,
	})
	const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 2.6), bodyMat)
	body.position.y = 1.7
	body.castShadow = true
	group.add(body)

	const drumMat = new THREE.MeshPhysicalMaterial({
		color: accent.clone(),
		transmission: 0.75,
		transparent: true,
	})
	const drum = new THREE.Mesh(
		new THREE.CylinderGeometry(0.9, 0.9, 0.35, 32),
		drumMat,
	)
	drum.rotation.x = Math.PI / 2
	drum.position.set(0, 1.7, 1.2)
	group.add(drum)

	const laundryCluster = new THREE.Group()
	laundryCluster.position.set(0, 1.7, 1.1)
	const cloth = new THREE.Mesh(
		new THREE.BoxGeometry(0.4, 0.4, 0.4),
		new THREE.MeshStandardMaterial({ color: primary.getHex() }),
	)
	laundryCluster.add(cloth)
	group.add(laundryCluster)

	const ledLight = new THREE.PointLight(accent.getHex(), 1.4, 6)
	ledLight.position.set(0, 3.6, 0)
	group.add(ledLight)

	group.userData = {
		machine,
		bodyMat,
		drumMat,
		laundryCluster,
		ledLight,
		baseColor,
		accent,
	}
	return group
}

function findMachineGroup(object: THREE.Object3D): MachineGroup | null {
	let current: THREE.Object3D | null = object
	while (current) {
		const candidate = current as MachineGroup
		if (candidate.userData?.machine) return candidate
		current = current.parent
	}
	return null
}
