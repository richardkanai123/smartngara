import type { GenericMutationCtx } from "convex/server";
import { v } from "convex/values";
import type { DataModel, Doc, Id } from "../_generated/dataModel";

export const logisticsKindValidator = v.union(
	v.literal("pickup-only"),
	v.literal("delivery-only"),
	v.literal("round-trip"),
);

export type LogisticsKind = Doc<"deliveries">["kind"];

export const DISPATCHABLE_COURIER_STATUSES = new Set<
	Doc<"couriers">["status"]
>(["available", "in-transit", "on-delivery"]);

export function logisticsKindNeedsPickup(kind: LogisticsKind): boolean {
	return kind === "pickup-only" || kind === "round-trip";
}

export function logisticsKindNeedsReturnDelivery(kind: LogisticsKind): boolean {
	return kind === "delivery-only" || kind === "round-trip";
}

export function resolveDeliveryAddresses(
	client: Doc<"clients">,
	deliveryAddressOverride?: string,
): {
	pickupAddress?: string;
	pickupPoint?: string;
	deliveryAddress?: string;
} {
	const pickup = client.pickupPoint?.trim() || undefined;
	const delivery =
		deliveryAddressOverride?.trim() ||
		client.deliveryAddress?.trim() ||
		pickup;

	return {
		pickupAddress: pickup,
		pickupPoint: pickup,
		deliveryAddress: delivery,
	};
}

export async function assertDispatchableCourier(
	ctx: GenericMutationCtx<DataModel>,
	courierId: Id<"couriers">,
) {
	const courier = await ctx.db.get(courierId);
	if (!courier) throw new Error("Courier not found");
	if (!courier.onboardingCompletedAt) {
		throw new Error("Courier onboarding is incomplete");
	}
	if (courier.status === "off-duty") {
		throw new Error("Courier is off duty");
	}
	if (!DISPATCHABLE_COURIER_STATUSES.has(courier.status)) {
		throw new Error("Courier is not available for dispatch");
	}
	return courier;
}

export async function setCourierRouteStatus(
	ctx: GenericMutationCtx<DataModel>,
	courierId: Id<"couriers">,
	leg: "pickup" | "delivery",
) {
	const status = leg === "pickup" ? "in-transit" : "on-delivery";
	await ctx.db.patch(courierId, {
		status,
		updatedAt: Date.now(),
	});
}

export async function releaseCourierIfIdle(
	ctx: GenericMutationCtx<DataModel>,
	courierId: Id<"couriers">,
) {
	await ctx.db.patch(courierId, {
		status: "available",
		updatedAt: Date.now(),
	});
}

export async function insertDeliveryForOrder(
	ctx: GenericMutationCtx<DataModel>,
	args: {
		orderId: Id<"orders">;
		kind: LogisticsKind;
		pickupCourierId?: Id<"couriers">;
		pickupAddress?: string;
		pickupPoint?: string;
		deliveryAddress?: string;
	},
) {
	const now = Date.now();
	const initialStatus =
		args.pickupCourierId !== undefined ? ("picking-up" as const) : ("pending" as const);

	return await ctx.db.insert("deliveries", {
		orderId: args.orderId,
		kind: args.kind,
		status: initialStatus,
		pickupCourierId: args.pickupCourierId,
		pickupAddress: args.pickupAddress,
		pickupPoint: args.pickupPoint,
		deliveryAddress: args.deliveryAddress,
		createdAt: now,
		updatedAt: now,
	});
}

export function initialOrderStatusForLogistics(
	kind: LogisticsKind,
	hasPickupCourier: boolean,
): Doc<"orders">["status"] {
	if (hasPickupCourier && logisticsKindNeedsPickup(kind)) {
		return "in-transit";
	}
	return "pending";
}