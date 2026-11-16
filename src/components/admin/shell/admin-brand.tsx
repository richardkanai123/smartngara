import Image from "next/image"
import Link from "next/link"
import { memo } from "react"

const brandLogo = (
	<Image src="/rounded.png" alt="" width={32} height={32} className="size-8" />
)

export const AdminBrand = memo(function AdminBrand() {
	return (
		<Link href="/admin" className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-5">
			{brandLogo}
			<div className="min-w-0 leading-tight">
				<p className="text-sm font-semibold text-sidebar-foreground">Smart Ngara</p>
				<p className="text-[11px] text-muted-foreground">Laundry POS</p>
			</div>
		</Link>
	)
})
