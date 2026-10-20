"use client"

import { api } from "@convex/_generated/api"
import { zodResolver } from "@hookform/resolvers/zod"
import { useConvexAuth, useMutation, useQuery } from "convex/react"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"

import { Button } from "@/components/ui/button"
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { PASSWORD_REGEX, PHONE_REGEX } from "@/lib/constants"
import { authClient } from "@/lib/auth-client"
import { AuthSplit } from "./Authsplit"

const formSchema = z
    .object({
        name: z.string().min(1, "Name is required"),
        email: z.email("Invalid email address"),
        phone: z.string().regex(PHONE_REGEX, "Invalid phone number"),
        password: z
            .string()
            .min(6, "Password must be at least 6 characters.")
            .regex(
                PASSWORD_REGEX,
                "Password must contain at least one uppercase letter, one lowercase letter, and one number",
            ),
        confirmPassword: z
            .string()
            .min(6, "Password must be at least 6 characters.")
            .regex(
                PASSWORD_REGEX,
                "Password must contain at least one uppercase letter, one lowercase letter, and one number",
            ),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    })

const inputClassName =
    "h-11 border-transparent bg-muted px-3 text-sm text-foreground md:text-sm dark:bg-muted"

const inviteRoleLabel: Record<"client" | "courier" | "staff", string> = {
    client: "client",
    courier: "courier",
    staff: "staff member",
}

export const CreateUserForm = () => {
    const searchParams = useSearchParams()
    const inviteToken = searchParams.get("token")?.trim() || undefined

    const invitePreview = useQuery(
        api.lib.signup.validateInviteToken,
        inviteToken ? { token: inviteToken } : "skip",
    )
    const completeSignup = useMutation(api.lib.signup.completeSignup)
    const { isAuthenticated, isLoading: isConvexAuthLoading } = useConvexAuth()
    const [pendingSignup, setPendingSignup] = useState<{ inviteToken?: string } | null>(
        null,
    )
    const finishingSignupRef = useRef(false)

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
            phone: "",
        },
        mode: "onChange",
    })
    const [showPassword, setShowPassword] = useState(false)
    const router = useRouter()

    const inviteEmailLocked = Boolean(invitePreview?.email)

    useEffect(() => {
        if (invitePreview?.email) {
            form.setValue("email", invitePreview.email, { shouldValidate: true })
        }
    }, [invitePreview?.email, form])

    const inviteInvalid =
        Boolean(inviteToken) && invitePreview !== undefined && invitePreview === null

    const isFinishingSignup = pendingSignup !== null

    useEffect(() => {
        if (
            !pendingSignup ||
            isConvexAuthLoading ||
            !isAuthenticated ||
            finishingSignupRef.current
        ) {
            return
        }

        finishingSignupRef.current = true
        const { inviteToken: tokenForSignup } = pendingSignup

        void (async () => {
            try {
                await completeSignup({
                    inviteToken: tokenForSignup,
                })
                toast.success("Account created successfully")
                form.reset()
                setPendingSignup(null)
                router.push("/onboarding")
            } catch (error) {
                const message = error instanceof Error ? error.message : "Could not finish setting up your account"
                toast.error(message)
                setPendingSignup(null)
            } finally {
                finishingSignupRef.current = false
            }
        })()
    }, [
        pendingSignup,
        isConvexAuthLoading,
        isAuthenticated,
        completeSignup,
        form,
        router,
    ])

    async function onSubmit(data: z.infer<typeof formSchema>) {
        const tokenForSignup = invitePreview ? inviteToken : undefined

        try {
            const { error } = await authClient.signUp.email({
                name: data.name,
                email: data.email,
                password: data.password,
                phoneNumber: data.phone,
            })

            if (error) {
                toast.error(error.message || "An error occurred while creating the user")
                return
            }

            await authClient.getSession()
            setPendingSignup({ inviteToken: tokenForSignup })
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message || "An error occurred while creating the user")
            } else {
                toast.error("An unknown error occurred while creating the user")
            }
        }
    }

    const description =
        invitePreview
            ? `You’re joining as a ${inviteRoleLabel[invitePreview.role]}.`
            : "Create an account to manage your business."

    return (
        <AuthSplit description={description}>
            <div className="flex flex-col gap-6">
                <div>
                    <h1 className="font-heading text-2xl tracking-tight text-foreground">
                        Create account
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Already have an account?{" "}
                        <Link href="/login" className="text-primary underline-offset-4 hover:underline">
                            Sign in
                        </Link>
                        .
                    </p>
                    {inviteInvalid && (
                        <p className="mt-3 text-sm text-destructive" role="alert">
                            This invite link is invalid or has expired. You can still register as a
                            client without an invite.
                        </p>
                    )}
                </div>

                <form
                    id="form-create-user-form"
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="w-full"
                >
                    <FieldGroup>
                        <Controller
                            name="name"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-user-form-name">Name</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-form-name"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Your name"
                                        autoComplete="name"
                                        className={inputClassName}
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />

                        <Controller
                            name="email"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-user-form-email">Email</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-form-email"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="name@company.com"
                                        autoComplete="email"
                                        type="email"
                                        readOnly={inviteEmailLocked}
                                        disabled={inviteEmailLocked}
                                        className={inputClassName}
                                    />
                                    <FieldDescription>
                                        {inviteEmailLocked
                                            ? "This email is tied to your invite."
                                            : "Used to sign in."}
                                    </FieldDescription>
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />

                        <Controller
                            name="phone"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-user-form-phone">Phone</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-form-phone"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="0712345678"
                                        autoComplete="tel"
                                        type="tel"
                                        className={inputClassName}
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />

                        <Controller
                            name="password"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-user-form-password">Password</FieldLabel>
                                    <div className="relative">
                                        <Input
                                            {...field}
                                            id="form-create-user-form-password"
                                            aria-invalid={fieldState.invalid}
                                            placeholder="Create a password"
                                            autoComplete="new-password"
                                            type={showPassword ? "text" : "password"}
                                            className={`${inputClassName} pr-10`}
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                            aria-pressed={showPassword}
                                            onClick={() => setShowPassword((current) => !current)}
                                        >
                                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                                        </Button>
                                    </div>
                                    <FieldDescription>
                                        At least 6 characters, with upper, lower, and a number.
                                    </FieldDescription>
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />

                        <Controller
                            name="confirmPassword"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-create-user-form-confirm-password">
                                        Confirm password
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-form-confirm-password"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Repeat your password"
                                        autoComplete="new-password"
                                        type={showPassword ? "text" : "password"}
                                        className={inputClassName}
                                    />
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                    </FieldGroup>
                </form>

                <div className="flex flex-col gap-2">
                    <Button
                        disabled={
                            form.formState.isSubmitting ||
                            isFinishingSignup ||
                            !form.formState.isValid ||
                            (Boolean(inviteToken) && invitePreview === undefined)
                        }
                        type="submit"
                        form="form-create-user-form"
                        className="h-11 w-full text-sm uppercase tracking-wide"
                    >
                        {isFinishingSignup
                            ? "Finishing setup…"
                            : form.formState.isSubmitting
                                ? "Creating account"
                                : "Create account"}
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        className="h-10 w-full"
                        onClick={() => form.reset()}
                    >
                        Clear form
                    </Button>
                </div>
            </div>
        </AuthSplit>
    )
}
