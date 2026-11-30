"use client"

import { api } from "@convex/_generated/api"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "convex/react"
import { HomeIcon, Loader2, EyeIcon, EyeOffIcon } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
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
import { Skeleton } from "@/components/ui/skeleton"
import { authClient } from "@/lib/auth-client"
import { shiftStartSucceeded, startShiftWithRetry } from "@/lib/start-shift-with-retry"
import LogoutBtn from "./logout-btn"
import { AuthSplit } from "./Authsplit"

const formSchema = z.object({
    email: z.email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters."),
    rememberMe: z.boolean(),
})

const inputClassName =
    "h-11 border-transparent bg-muted px-3 text-sm text-foreground md:text-sm dark:bg-muted"

export const LoginForm = () => {
    const { data: session, isPending, error } = authClient.useSession()
    const [isLoading, startTransition] = useTransition()
    const [showPassword, setShowPassword] = useState(false)
    const router = useRouter()
    const startShift = useMutation(api.lib.shifts.startShift)
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            email: "",
            password: "",
            rememberMe: false,
        },
        mode: "onBlur",
    })

    async function onSubmit(data: z.infer<typeof formSchema>) {
        try {
            startTransition(async () => {
                await authClient.signIn.email(
                    {
                        email: data.email,
                        password: data.password,
                        rememberMe: data.rememberMe,
                    },
                    {
                        onSuccess: async () => {
                            toast.success("Logged in successfully")
                            form.reset()

                            const shiftResult = await startShiftWithRetry(startShift)
                            if (shiftStartSucceeded(shiftResult)) {
                                toast.success("Shift started — you are on duty")
                            }

                            router.push("/")
                        },
                        onError: ({ error }) => {
                            toast.error(error.message || "Failed to login")
                        },
                    },
                )
            })
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message || "Failed to login")
            }
        }
    }

    if (isPending) {
        return (
            <AuthSplit
                description="Checking whether you already have a session."
            >
                <div className="flex flex-col gap-4" aria-busy="true" aria-live="polite">
                    <Skeleton className="h-7 w-24" />
                    <Skeleton className="h-4 w-56" />
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-11 w-full" />
                    <Skeleton className="h-11 w-full" />
                </div>
            </AuthSplit>
        )
    }

    if (error) {
        return (
            <AuthSplit description="We could not read your session.">
                <div className="flex flex-col gap-4">
                    <h1 className="font-heading text-2xl tracking-tight text-foreground">
                        Login unavailable
                    </h1>
                    <p className="text-sm text-destructive" role="alert">
                        {error.message || "Something went wrong while checking your session."}
                    </p>
                    <Button type="button" variant="outline" onClick={() => router.refresh()}>
                        Try again
                    </Button>
                </div>
            </AuthSplit>
        )
    }

    if (session) {
        return (
            <AuthSplit description="You are already signed in. Continue to the app, or sign out.">
                <div className="flex flex-col gap-4">
                    <h1 className="font-heading text-2xl tracking-tight text-foreground">
                        Signed in
                    </h1>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                        You are already logged in as {session.user?.name}.
                    </p>
                    <Button type="button" className="h-11 w-full" onClick={() => router.push("/")}>
                        Go home
                        <HomeIcon data-icon="inline-end" />
                    </Button>
                    <LogoutBtn />
                </div>
            </AuthSplit>
        )
    }

    return (
        <AuthSplit description="Sign in to manage your business from one account.">
            <div className="flex flex-col gap-6">
                <div>
                    <h1 className="font-heading text-2xl tracking-tight text-foreground">Login</h1>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Don&apos;t have an account?{" "}
                        <Link
                            href="/register"
                            className="text-primary underline-offset-4 hover:underline"
                        >
                            Create your account
                        </Link>
                        .
                    </p>
                </div>

                <form id="form-login-form" className="w-full" onSubmit={form.handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <Controller
                            name="email"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-login-form-email">Email</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-login-form-email"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="name@company.com"
                                        autoComplete="email"
                                        type="email"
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
                                    <FieldLabel htmlFor="form-login-form-password">Password</FieldLabel>
                                    <div className="relative">
                                        <Input
                                            {...field}
                                            id="form-login-form-password"
                                            aria-invalid={fieldState.invalid}
                                            placeholder="Enter your password"
                                            autoComplete="current-password"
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
                                    <FieldDescription>At least 6 characters.</FieldDescription>
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                        <Controller
                            name="rememberMe"
                            control={form.control}
                            render={({ field }) => (
                                <label className="flex w-fit items-center gap-2 text-sm text-foreground">
                                    <input
                                        type="checkbox"
                                        className="size-4 shrink-0 rounded-none border border-input accent-primary"
                                        name={field.name}
                                        ref={field.ref}
                                        checked={field.value}
                                        onBlur={field.onBlur}
                                        onChange={(event) => field.onChange(event.target.checked)}
                                    />
                                    Remember me
                                </label>
                            )}
                        />
                    </FieldGroup>
                </form>

                <div className="flex flex-col gap-3">
                    <Button
                        disabled={isLoading || form.formState.isSubmitting || !form.formState.isValid}
                        type="submit"
                        form="form-login-form"
                        className="h-11 w-full text-sm uppercase tracking-wide"
                    >
                        {isLoading ? <Loader2 className="animate-spin" /> : null}
                        {isLoading ? "Signing in" : "Login"}
                    </Button>
                    <Link
                        href="/reset-password"
                        className="text-center text-sm text-primary underline-offset-4 hover:underline"
                    >
                        Forgot password?
                    </Link>
                </div>
            </div>
        </AuthSplit>
    )
}
