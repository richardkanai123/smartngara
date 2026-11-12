"use client"

import { format } from "date-fns"
import { useEffect, useState } from "react"

export function AdminClock() {
	const [now, setNow] = useState<Date | null>(null)

	useEffect(() => {
		let timer = 0
		const tick = () => {
			setNow(new Date())
			timer = window.setTimeout(tick, 1000 - (Date.now() % 1000))
		}
		tick()
		return () => window.clearTimeout(timer)
	}, [])

	return (
		<p className="hidden min-w-36 text-right text-xs leading-tight text-muted-foreground tabular-nums md:block">
			{now ? (
				<>
					<span className="block text-foreground">{format(now, "EEE, d MMM yyyy")}</span>
					<time dateTime={now.toISOString()}>{format(now, "h:mm:ss a")}</time>
				</>
			) : null}
		</p>
	)
}
