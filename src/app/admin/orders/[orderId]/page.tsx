import { AdminOrderDetailPage } from "@/components/admin/orders/admin-order-detail-page"

type PageProps = {
	params: Promise<{ orderId: string }>
}

export default async function AdminOrderDetailRoute({ params }: PageProps) {
	const { orderId } = await params
	return <AdminOrderDetailPage orderId={orderId} />
}