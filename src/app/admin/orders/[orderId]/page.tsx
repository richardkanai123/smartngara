import { Suspense } from "react"

import { AdminOrderDetailPage } from "@/components/admin/orders/admin-order-detail-page"
import { OrderDetailSkeleton } from "@/components/admin/orders/order-detail-skeleton"

type PageProps = {
	params: Promise<{ orderId: string }>
}

async function AdminOrderDetailRoute({ params }: PageProps) {
	const { orderId } = await params
	return <AdminOrderDetailPage orderId={orderId} />
}

export default function AdminOrderDetailPageRoute(props: PageProps) {
	return (
		<Suspense fallback={<OrderDetailSkeleton />}>
			<AdminOrderDetailRoute {...props} />
		</Suspense>
	)
}