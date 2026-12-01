import { v } from "convex/values";
import type { GenericMutationCtx, GenericQueryCtx } from "convex/server";
import type { DataModel } from "../_generated/dataModel";
import { mutation, query } from "../_generated/server";
import type { AppRole } from "./authHelpers";
import { getAuthUserOrNull, getRoleForUserId, requireAuthUser } from "./authHelpers";

const KENYA_ID_REGEX = /^\d{7,8}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.]+$/;

const vehicleValidator = v.union(
	v.literal("motorcycle"),
	v.literal("car"),
	v.literal("bicycle"),
	v.literal("other"),
);

function getUsernameFromUser(user: Record<string, unknown>): string | null {
	const username = user.username;
	if (typeof username === "string" && username.trim()) {
		return username.trim().toLowerCase();
	}
	return null;
}

function vehicleRegRequired(vehicle: "motorcycle" | "car" | "bicycle" | "other") {
	return vehicle !== "bicycle";
}

type OnboardingCtx = GenericQueryCtx<DataModel> | GenericMutationCtx<DataModel>;

async function getProfileCompletion(
	ctx: OnboardingCtx,
	userId: string,
	role: AppRole,
) {
	switch (role) {
		case "admin":
			return { isComplete: true as const };
		case "client": {
			const profile = await ctx.db
				.query("clients")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.first();
			if (!profile?.onboardingCompletedAt) {
				return { isComplete: false as const, profile };
			}
			return { isComplete: true as const, profile };
		}
		case "staff": {
			const profile = await ctx.db
				.query("staff")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.first();
			if (!profile?.onboardingCompletedAt) {
				return { isComplete: false as const, profile };
			}
			return { isComplete: true as const, profile };
		}
		case "courier": {
			const profile = await ctx.db
				.query("couriers")
				.withIndex("by_userId", (q) => q.eq("userId", userId))
				.first();
			if (!profile?.onboardingCompletedAt) {
				return { isComplete: false as const, profile };
			}
			return { isComplete: true as const, profile };
		}
		default:
			return { isComplete: false as const, profile: null };
	}
}

export const getOnboardingStatus = query({
	args: {},
	handler: async (ctx) => {
		const user = await getAuthUserOrNull(ctx);
		if (!user) return null;

		const role = await getRoleForUserId(ctx, user._id);
		if (!role) {
			return {
				role: null,
				isComplete: false,
				skipOnboarding: false,
				username: getUsernameFromUser(user as Record<string, unknown>),
				profile: null,
			};
		}

		if (role === "admin") {
			return {
				role,
				isComplete: true,
				skipOnboarding: true,
				username: getUsernameFromUser(user as Record<string, unknown>),
				profile: null,
			};
		}

		const completion = await getProfileCompletion(ctx, user._id, role);
		const profile = completion.profile;

		return {
			role,
			isComplete: completion.isComplete,
			skipOnboarding: false,
			username: getUsernameFromUser(user as Record<string, unknown>),
			profile: profile
				? {
					name: profile.name,
					phone: profile.phone,
					email: "email" in profile ? profile.email : undefined,
					pickupPoint:
						role === "client" && "pickupPoint" in profile
							? profile.pickupPoint
							: undefined,
					deliveryAddress:
						role === "client" && "deliveryAddress" in profile
							? profile.deliveryAddress
							: undefined,
					vehicle:
						role === "courier" && "vehicle" in profile
							? profile.vehicle
							: undefined,
					vehicleReg:
						role === "courier" && "vehicleReg" in profile
							? profile.vehicleReg
							: undefined,
					idNumber:
						role === "staff" && "idNumber" in profile
							? profile.idNumber
							: undefined,
				}
				: null,
		};
	},
});

export const completeOnboarding = mutation({
	args: {
		username: v.string(),
		name: v.optional(v.string()),
		phone: v.optional(v.string()),
		pickupPoint: v.optional(v.string()),
		deliveryAddress: v.optional(v.string()),
		vehicle: v.optional(vehicleValidator),
		vehicleReg: v.optional(v.string()),
		idNumber: v.optional(v.string()),
	},
	handler: async (ctx, args) => {
		const user = await requireAuthUser(ctx);
		const role = await getRoleForUserId(ctx, user._id);

		if (!role) {
			throw new Error("Account role not found. Finish sign-up first.");
		}
		if (role === "admin") {
			return { isComplete: true, role };
		}

		const username = args.username.trim().toLowerCase();
		if (username.length < 3 || username.length > 30) {
			throw new Error("Username must be 3 to 30 characters");
		}
		if (!USERNAME_REGEX.test(username)) {
			throw new Error(
				"Username can only use letters, numbers, underscores, and periods",
			);
		}

		const authUsername = getUsernameFromUser(user as Record<string, unknown>);
		if (!authUsername || authUsername !== username) {
			throw new Error(
				"Save your username in your account before completing onboarding",
			);
		}

		const now = Date.now();
		const name = args.name?.trim() || user.name;
		const phone = args.phone?.trim() ?? user.phoneNumber ?? "";

		switch (role) {
			case "client": {
				const pickupPoint = args.pickupPoint?.trim();
				if (!pickupPoint) {
					throw new Error("Pickup point is required");
				}

				const profile = await ctx.db
					.query("clients")
					.withIndex("by_userId", (q) => q.eq("userId", user._id))
					.first();
				if (!profile) {
					throw new Error("Client profile not found");
				}

				const deliveryAddress = args.deliveryAddress?.trim() || undefined;

				await ctx.db.patch(profile._id, {
					name,
					phone,
					pickupPoint,
					deliveryAddress,
					onboardingCompletedAt: now,
					updatedAt: now,
				});
				break;
			}
			case "staff": {
				const idNumber = args.idNumber?.trim();
				if (!idNumber || !KENYA_ID_REGEX.test(idNumber)) {
					throw new Error("Enter a valid Kenyan ID number (7 or 8 digits)");
				}

				const taken = await ctx.db
					.query("staff")
					.withIndex("by_idNumber", (q) => q.eq("idNumber", idNumber))
					.first();
				if (taken && taken.userId !== user._id) {
					throw new Error("This ID number is already registered");
				}

				const profile = await ctx.db
					.query("staff")
					.withIndex("by_userId", (q) => q.eq("userId", user._id))
					.first();
				if (!profile) {
					throw new Error("Staff profile not found");
				}

				await ctx.db.patch(profile._id, {
					name,
					phone,
					idNumber,
					onboardingCompletedAt: now,
					updatedAt: now,
				});
				break;
			}
			case "courier": {
				const vehicle = args.vehicle ?? "motorcycle";
				const vehicleReg = args.vehicleReg?.trim();
				if (vehicleRegRequired(vehicle) && !vehicleReg) {
					throw new Error("Vehicle registration is required for this vehicle type");
				}

				const profile = await ctx.db
					.query("couriers")
					.withIndex("by_userId", (q) => q.eq("userId", user._id))
					.first();
				if (!profile) {
					throw new Error("Courier profile not found");
				}

				await ctx.db.patch(profile._id, {
					name,
					phone,
					vehicle,
					vehicleReg: vehicleReg || undefined,
					onboardingCompletedAt: now,
					updatedAt: now,
				});
				break;
			}
		}

		return { isComplete: true, role };
	},
});
