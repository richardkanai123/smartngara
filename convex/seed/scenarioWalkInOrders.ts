import { v } from "convex/values";
import type { Id } from "../_generated/dataModel";
import { internalMutation } from "../_generated/server";
import {
	allocateOrderNumber,
	findOrCreateWalkInClient,
} from "../lib/clientHelpers";
import type { LogisticsKind } from "../lib/deliveryHelpers";
import {
	initialOrderStatusForLogistics,
	insertDeliveryForOrder,
	resolveDeliveryAddresses,
	setCourierRouteStatus,
} from "../lib/deliveryHelpers";

type Scenario = {
	name: string;
	phone: string;
	email: string;
	pickupPoint?: string;
	deliveryAddress?: string;
	requiresLogistics: boolean;
	logisticsKind?: LogisticsKind;
	deliveryAddressOverride?: string;
	ironing: boolean;
	instructions: string;
	itemName: string;
};

const SCENARIOS: Scenario[] = [
	{
		name: "Wanjiku Muthoni",
		phone: "0721000101",
		email: "wanjiku.muthoni@demo.smartngara.test",
		requiresLogistics: false,
		ironing: false,
		instructions: "Seed: counter drop-off, customer waits on site",
		itemName: "Wash & fold",
	},
	{
		name: "Otieno Akinyi",
		phone: "0721000102",
		email: "otieno.akinyi@demo.smartngara.test",
		requiresLogistics: false,
		ironing: true,
		instructions: "Seed: counter drop-off with ironing",
		itemName: "Shirts (ironing)",
	},
	{
		name: "Kamau Ndungu",
		phone: "0721000103",
		email: "kamau.ndungu@demo.smartngara.test",
		pickupPoint: "Kilimani, Argwings Kodhek Rd, Gate B",
		requiresLogistics: true,
		logisticsKind: "pickup-only",
		ironing: false,
		instructions: "Seed: pickup only — courier collects, customer collects at shop",
		itemName: "Wash & fold",
	},
	{
		name: "Achieng Omondi",
		phone: "0721000104",
		email: "achieng.omondi@demo.smartngara.test",
		pickupPoint: "South B, Muhoho Ave Block 4",
		requiresLogistics: true,
		logisticsKind: "pickup-only",
		ironing: true,
		instructions: "Seed: pickup only with ironing line item",
		itemName: "Duvet cover",
	},
	{
		name: "Kipchoge Bett",
		phone: "0721000105",
		email: "kipchoge.bett@demo.smartngara.test",
		pickupPoint: "Westlands, Ring Rd Parklands",
		deliveryAddress: "Westlands, Sarit Centre pickup desk",
		requiresLogistics: true,
		logisticsKind: "round-trip",
		ironing: false,
		instructions: "Seed: round trip — pickup and return delivery",
		itemName: "Wash & fold",
	},
	{
		name: "Njeri Waweru",
		phone: "0721000106",
		email: "njeri.waweru@demo.smartngara.test",
		pickupPoint: "Parklands, 4th Parklands Ave",
		deliveryAddress: "Lavington, Valley Arcade drop-off",
		requiresLogistics: true,
		logisticsKind: "round-trip",
		deliveryAddressOverride: "Karen, Hub Karen mall entrance",
		ironing: false,
		instructions: "Seed: round trip with order-level return address override",
		itemName: "Curtain panels",
	},
	{
		name: "Barasa Chebet",
		phone: "0721000107",
		email: "barasa.chebet@demo.smartngara.test",
		deliveryAddress: "Eastleigh, 1st Ave near main stage",
		requiresLogistics: true,
		logisticsKind: "delivery-only",
		ironing: false,
		instructions: "Seed: delivery only — customer dropped bags at counter",
		itemName: "Wash & fold",
	},
	{
		name: "Zainab Hassan",
		phone: "0721000108",
		email: "zainab.hassan@demo.smartngara.test",
		deliveryAddress: "Ngara, Desai Rd Apartments A4",
		requiresLogistics: true,
		logisticsKind: "delivery-only",
		ironing: true,
		instructions: "Seed: delivery only with ironing",
		itemName: "Office wear bundle",
	},
	{
		name: "Mwangi Kariuki",
		phone: "0721000109",
		email: "mwangi.kariuki@demo.smartngara.test",
		deliveryAddress: "Thika Rd, TRM mall west exit",
		requiresLogistics: true,
		logisticsKind: "delivery-only",
		deliveryAddressOverride: "Ruiru, Tatu City resident drop",
		ironing: false,
		instructions: "Seed: delivery only with per-order delivery override",
		itemName: "Bedding set",
	},
	{
		name: "Atieno Adhiambo",
		phone: "0721000110",
		email: "atieno.adhiambo@demo.smartngara.test",
		pickupPoint: "Kibera, Olympic Stage lane 2",
		deliveryAddress: "Kibera, Olympic Stage lane 2 (same)",
		requiresLogistics: true,
		logisticsKind: "round-trip",
		ironing: false,
		instructions: "Seed: round trip when pickup and delivery match client profile",
		itemName: "Childrens school uniforms",
	},
];

export const seedKenyanWalkInScenarioOrders = internalMutation({
	args: {
		staffName: v.optional(v.string()),
		courierName: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const staffMembers = await ctx.db.query("staff").collect();
		const onDuty =
			staffMembers.find((s) => s.name === (args.staffName ?? "Staff Two")) ??
			staffMembers.find((s) => s.status === "on-duty");
		if (!onDuty) {
			throw new Error("No on-duty staff found for seeded orders");
		}

		const couriers = await ctx.db.query("couriers").collect();
		const pickupCourier =
			couriers.find((c) => c.name === (args.courierName ?? "Courier Two")) ??
			couriers.find(
				(c) => c.onboardingCompletedAt && c.status !== "off-duty",
			);
		if (!pickupCourier) {
			throw new Error("No dispatchable courier found for pickup/round-trip seeds");
		}

		const now = Date.now();
		const results: {
			clientId: Id<"clients">;
			orderId: Id<"orders">;
			orderNumber: string;
			status: string;
			logistics: string;
			clientName: string;
		}[] = [];

		for (const scenario of SCENARIOS) {
			const { clientId, client } = await findOrCreateWalkInClient(ctx, {
				name: scenario.name,
				phone: scenario.phone,
				email: scenario.email,
				pickupPoint: scenario.pickupPoint,
				deliveryAddress: scenario.deliveryAddress,
			});

			const items = [
				{
					name: scenario.itemName,
					quantity: 1,
				},
			];

			const logisticsKind = scenario.logisticsKind;
			const needsPickup =
				scenario.requiresLogistics &&
				logisticsKind &&
				(logisticsKind === "pickup-only" || logisticsKind === "round-trip");

			const pickupCourierId = needsPickup ? pickupCourier._id : undefined;

			const orderStatus =
				scenario.requiresLogistics && logisticsKind
					? initialOrderStatusForLogistics(
						logisticsKind,
						pickupCourierId !== undefined,
					)
					: "pending";

			const orderNumber = await allocateOrderNumber(ctx);
			const orderId = await ctx.db.insert("orders", {
				clientId,
				handledByStaffId: onDuty._id,
				orderNumber,
				status: orderStatus,
				items,
				requiresLogistics: scenario.requiresLogistics,
				ironing: scenario.ironing,
				instructions: scenario.instructions,
				createdAt: now,
				updatedAt: now,
			});

			if (scenario.requiresLogistics && logisticsKind) {
				const addresses = resolveDeliveryAddresses(
					client,
					scenario.deliveryAddressOverride,
				);
				const deliveryId = await insertDeliveryForOrder(ctx, {
					orderId,
					kind: logisticsKind,
					pickupCourierId,
					...addresses,
				});
				await ctx.db.patch(orderId, { deliveryId, updatedAt: now });
				if (pickupCourierId) {
					await setCourierRouteStatus(ctx, pickupCourierId, "pickup");
				}
			}

			results.push({
				clientId,
				orderId,
				orderNumber,
				status: orderStatus,
				logistics: scenario.requiresLogistics
					? (logisticsKind ?? "unknown")
					: "counter",
				clientName: scenario.name,
			});
		}

		return {
			staffId: onDuty._id,
			staffName: onDuty.name,
			courierId: pickupCourier._id,
			courierName: pickupCourier.name,
			inserted: results.length,
			orders: results,
		};
	},
});