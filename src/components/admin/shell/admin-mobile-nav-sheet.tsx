import { memo, useCallback } from "react"

import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"

import { AdminBrand } from "./admin-brand"
import { AdminNavLinks } from "./admin-nav-links"
import { AdminSidebarFooter } from "./admin-sidebar-footer"

type AdminMobileNavSheetProps = {
	open: boolean
	onOpenChange: (open: boolean) => void
}

export const AdminMobileNavSheet = memo(function AdminMobileNavSheet({
	open,
	onOpenChange,
}: AdminMobileNavSheetProps) {
	const closeMenu = useCallback(() => onOpenChange(false), [onOpenChange])

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="left" className="w-[min(17rem,85vw)] gap-0 border-sidebar-border bg-sidebar p-0">
				<SheetTitle className="sr-only">Admin menu</SheetTitle>
				<AdminBrand />
				<AdminNavLinks onNavigate={closeMenu} />
				<AdminSidebarFooter />
			</SheetContent>
		</Sheet>
	)
})
