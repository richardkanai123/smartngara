"use client"

import { api } from "@convex/_generated/api"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery } from "convex/react"
import { motion, useReducedMotion } from "motion/react"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef } from "react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"

import { AuthSplit } from "@/components/auth/Authsplit"
import { authBrandEase } from "@/components/auth/auth-brand-image"
import { Button } from "@/components/ui/button"
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select"
import {
	KENYA_ID_REGEX,
	PHONE_REGEX,
	USERNAME_REGEX,
} from "@/lib/constants"
import { authClient } from "@/lib/auth-client"
import { startShiftWithRetry } from "@/lib/start-shift-with-retry"

const inputClassName =
	"h-11 border-transparent bg-muted px-3 text-sm text-foreground md:text-sm dark:bg-muted"

type OnboardingRole = "client" | "staff" | "courier"

const roleCopy: Record<
	OnboardingRole,
	{ title: string; description: string; aside: string }
> = {
	client: {
		title: "Finish your client profile",
		description: "Choose a username and where we should pick up laundry.",
		aside: "Set how you appear in the shop and on orders.",
	},
	staff: {
		title: "Finish your staff profile",
		description: "Add your username and staff ID for the team directory.",
		aside: "Confirm your contact details for shift coordination.",
	},
	courier: {
		title: "Finish your courier profile",
		description: "Tell us what you ride and how to reach you on the road.",
		aside: "Vehicle details help dispatch assign the right runs.",
	},
}

function buildOnboardingSchema(role: OnboardingRole) {
	return z
		.object({
			username: z
				.string()
				.min(3, "At least 3 characters")
				.max(30, "At most 30 characters")
				.regex(
					USERNAME_REGEX,
					"Letters, numbers, underscores, and periods only",
				),
			name: z.string().min(1, "Name is required"),
			phone: z.string().regex(PHONE_REGEX, "Invalid phone number"),
			pickupPoint: z.string().optional(),
			deliveryAddress: z.string().optional(),
			idNumber: z.string().optional(),
			vehicle: z
				.enum(["motorcycle", "car", "bicycle", "other"])
				.optional(),
			vehicleReg: z.string().optional(),
		})
		.superRefine((data, ctx) => {
			if (role === "client") {
				if (!data.pickupPoint?.trim()) {
					ctx.addIssue({
						code: "custom",
						message: "Pickup point is required",
						path: ["pickupPoint"],
					})
				}
			}
			if (role === "staff") {
				const id = data.idNumber?.trim() ?? ""
				if (!KENYA_ID_REGEX.test(id)) {
					ctx.addIssue({
						code: "custom",
						message: "Enter 7 or 8 digits",
						path: ["idNumber"],
					})
				}
			}
			if (role === "courier") {
				const vehicle = data.vehicle ?? "motorcycle"
				if (vehicle !== "bicycle" && !data.vehicleReg?.trim()) {
					ctx.addIssue({
						code: "custom",
						message: "Registration is required for this vehicle",
						path: ["vehicleReg"],
					})
				}
			}
		})
}

type OnboardingValues = z.infer<ReturnType<typeof buildOnboardingSchema>>

export function OnboardingForm() {
	const router = useRouter()
	const reduceMotion = useReducedMotion()
	const status = useQuery(api.lib.onboarding.getOnboardingStatus)
	const completeOnboarding = useMutation(api.lib.onboarding.completeOnboarding)
	const startShift = useMutation(api.lib.shifts.startShift)

	const role: OnboardingRole =
		status?.role === "staff" || status?.role === "courier"
			? status.role
			: "client"

	const schema = useMemo(() => buildOnboardingSchema(role), [role])

	const form = useForm<OnboardingValues>({
		resolver: zodResolver(schema),
		defaultValues: {
			username: "",
			name: "",
			phone: "",
			pickupPoint: "",
			deliveryAddress: "",
			idNumber: "",
			vehicle: "motorcycle",
			vehicleReg: "",
		},
		mode: "onChange",
	})

	useEffect(() => {
		form.clearErrors()
	}, [role, form])

	const hydratedRef = useRef(false)
	useEffect(() => {
		if (hydratedRef.current || !status || status.isComplete) return
		if (!status.profile && !status.username) return
		hydratedRef.current = true
		form.reset({
			username: status.username ?? "",
			name: status.profile?.name ?? "",
			phone: status.profile?.phone ?? "",
			pickupPoint: status.profile?.pickupPoint ?? "",
			deliveryAddress: status.profile?.deliveryAddress ?? "",
			idNumber: status.profile?.idNumber ?? "",
			vehicle: status.profile?.vehicle ?? "motorcycle",
			vehicleReg: status.profile?.vehicleReg ?? "",
		})
	}, [status, form])

	const watchedVehicle = form.watch("vehicle")
	const vehicleRegRequired =
		role === "courier" && watchedVehicle && watchedVehicle !== "bicycle"

	if (status === undefined) {
		return (
			<div className="mx-auto max-w-4xl px-4 py-10 text-sm text-muted-foreground">
				Loading…
			</div>
		)
	}

	if (status === null) {
		return (
			<div className="mx-auto max-w-lg px-4 py-10 text-center text-sm text-muted-foreground">
				Sign in to continue setup.
			</div>
		)
	}

	if (status.skipOnboarding || status.isComplete) {
		return (
			<div className="mx-auto max-w-lg px-4 py-10 text-center text-sm text-muted-foreground">
				Redirecting…
			</div>
		)
	}

	const copy = roleCopy[role]

	async function onSubmit(data: OnboardingValues) {
		try {
			const username = data.username.trim().toLowerCase()

			const currentUsername = status?.username?.toLowerCase()
			if (currentUsername !== username) {
				const availability = await authClient.isUsernameAvailable({ username })
				if (availability.error) {
					toast.error(
						availability.error.message || "Could not check username",
					)
					return
				}
				if (!availability.data?.available) {
					toast.error("Username is already taken")
					return
				}
			}

			const { error: authError } = await authClient.updateUser({
				username,
				name: data.name.trim(),
				phoneNumber: data.phone.trim(),
			})

			if (authError) {
				toast.error(authError.message || "Could not update account")
				return
			}

			await completeOnboarding({
				username,
				name: data.name.trim(),
				phone: data.phone.trim(),
				pickupPoint:
					role === "client" ? data.pickupPoint?.trim() : undefined,
				deliveryAddress:
					role === "client" ? data.deliveryAddress?.trim() || undefined : undefined,
				idNumber: role === "staff" ? data.idNumber?.trim() : undefined,
				vehicle: role === "courier" ? data.vehicle : undefined,
				vehicleReg:
					role === "courier"
						? data.vehicleReg?.trim() || undefined
						: undefined,
			})

			if (role === "staff") {
				void startShiftWithRetry(startShift)
			}

			toast.success("Profile ready")
			router.replace("/")
		} catch (error) {
			const message =
				error instanceof Error
					? error.message
					: "Could not complete onboarding"
			toast.error(message)
		}
	}

	return (
		<motion.div
			className="w-full"
			initial={reduceMotion ? false : { opacity: 0, y: 10 }}
			animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
			transition={{ duration: 0.5, ease: authBrandEase }}
		>
			<AuthSplit description={copy.aside} brandImageSrc="/settings.png">
				<div className="flex flex-col gap-6">
					<div>
						<h1 className="font-heading text-2xl tracking-tight text-foreground">
							{copy.title}
						</h1>
						<p className="mt-2 text-sm leading-relaxed text-muted-foreground">
							{copy.description}
						</p>
					</div>

					<form
						id="onboarding-form"
						onSubmit={form.handleSubmit(onSubmit)}
						className="w-full"
					>
						<FieldGroup>
							<Controller
								name="username"
								control={form.control}
								render={({ field, fieldState }) => (
									<Field data-invalid={fieldState.invalid}>
										<FieldLabel htmlFor="onboarding-username">
											Username
										</FieldLabel>
										<Input
											{...field}
											id="onboarding-username"
											autoComplete="username"
											placeholder="johndoe"
											className={inputClassName}
											aria-invalid={fieldState.invalid}
										/>
										<FieldDescription>
											Used to sign in. Lowercase letters, numbers, _ and .
										</FieldDescription>
										{fieldState.invalid && (
											<FieldError errors={[fieldState.error]} />
										)}
									</Field>
								)}
							/>

							<Controller
								name="name"
								control={form.control}
								render={({ field, fieldState }) => (
									<Field data-invalid={fieldState.invalid}>
										<FieldLabel htmlFor="onboarding-name">Full name</FieldLabel>
										<Input
											{...field}
											id="onboarding-name"
											autoComplete="name"
											className={inputClassName}
											aria-invalid={fieldState.invalid}
										/>
										{fieldState.invalid && (
											<FieldError errors={[fieldState.error]} />
										)}
									</Field>
								)}
							/>

							<Controller
								name="phone"
								control={form.control}
								render={({ field, fieldState }) => (
									<Field data-invalid={fieldState.invalid}>
										<FieldLabel htmlFor="onboarding-phone">Phone</FieldLabel>
										<Input
											{...field}
											id="onboarding-phone"
											type="tel"
											autoComplete="tel"
											placeholder="0712345678"
											className={inputClassName}
											aria-invalid={fieldState.invalid}
										/>
										{fieldState.invalid && (
											<FieldError errors={[fieldState.error]} />
										)}
									</Field>
								)}
							/>

							{role === "client" && (
								<Controller
									name="pickupPoint"
									control={form.control}
									render={({ field, fieldState }) => (
										<Field data-invalid={fieldState.invalid}>
											<FieldLabel htmlFor="onboarding-pickup">
												Pickup point
											</FieldLabel>
											<Input
												{...field}
												id="onboarding-pickup"
												placeholder="Estate, street, or landmark"
												className={inputClassName}
												aria-invalid={fieldState.invalid}
											/>
											<FieldDescription>
												Where couriers should collect laundry.
											</FieldDescription>
											{fieldState.invalid && (
												<FieldError errors={[fieldState.error]} />
											)}
										</Field>
									)}
								/>
							)}

							{role === "client" && (
								<Controller
									name="deliveryAddress"
									control={form.control}
									render={({ field, fieldState }) => (
										<Field data-invalid={fieldState.invalid}>
											<FieldLabel htmlFor="onboarding-delivery">
												Return delivery address
											</FieldLabel>
											<Input
												{...field}
												id="onboarding-delivery"
												placeholder="Same as pickup if left blank"
												className={inputClassName}
												aria-invalid={fieldState.invalid}
											/>
											<FieldDescription>
												Where clean laundry is dropped off after processing.
											</FieldDescription>
											{fieldState.invalid && (
												<FieldError errors={[fieldState.error]} />
											)}
										</Field>
									)}
								/>
							)}

							{role === "staff" && (
								<Controller
									name="idNumber"
									control={form.control}
									render={({ field, fieldState }) => (
										<Field data-invalid={fieldState.invalid}>
											<FieldLabel htmlFor="onboarding-id">
												National ID number
											</FieldLabel>
											<Input
												{...field}
												id="onboarding-id"
												inputMode="numeric"
												placeholder="12345678"
												className={inputClassName}
												aria-invalid={fieldState.invalid}
											/>
											{fieldState.invalid && (
												<FieldError errors={[fieldState.error]} />
											)}
										</Field>
									)}
								/>
							)}

							{role === "courier" && (
								<>
									<Controller
										name="vehicle"
										control={form.control}
										render={({ field, fieldState }) => (
											<Field data-invalid={fieldState.invalid}>
												<FieldLabel>Vehicle type</FieldLabel>
												<Select
													value={field.value ?? "motorcycle"}
													onValueChange={field.onChange}
												>
													<SelectTrigger className={inputClassName}>
														<SelectValue placeholder="Select vehicle" />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="motorcycle">
															Motorcycle
														</SelectItem>
														<SelectItem value="car">Car</SelectItem>
														<SelectItem value="bicycle">Bicycle</SelectItem>
														<SelectItem value="other">Other</SelectItem>
													</SelectContent>
												</Select>
												{fieldState.invalid && (
													<FieldError errors={[fieldState.error]} />
												)}
											</Field>
										)}
									/>

									<Controller
										name="vehicleReg"
										control={form.control}
										render={({ field, fieldState }) => (
											<Field data-invalid={fieldState.invalid}>
												<FieldLabel htmlFor="onboarding-vehicle-reg">
													Registration
													{vehicleRegRequired ? "" : " (optional)"}
												</FieldLabel>
												<Input
													{...field}
													id="onboarding-vehicle-reg"
													placeholder="KAA 123A"
													className={inputClassName}
													aria-invalid={fieldState.invalid}
												/>
												{fieldState.invalid && (
													<FieldError errors={[fieldState.error]} />
												)}
											</Field>
										)}
									/>
								</>
							)}
						</FieldGroup>
					</form>

					<Button
						type="submit"
						form="onboarding-form"
						disabled={form.formState.isSubmitting || !form.formState.isValid}
						className="h-11 w-full text-sm uppercase tracking-wide active:scale-[0.98]"
					>
						{form.formState.isSubmitting ? "Saving…" : "Complete setup"}
					</Button>
				</div>
			</AuthSplit>
		</motion.div>
	)
}
