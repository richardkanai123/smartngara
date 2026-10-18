"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import * as z from "zod"

import { Button } from "@/components/ui/button"
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { EyeIcon, EyeOffIcon, HomeIcon, Loader2, LogInIcon, XIcon } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import LogoutBtn from "./logout-btn"

const formSchema = z.object({
    email: z.email("Invalid email address"),
    password: z.string().min(6, "Password must be at least 6 characters."),
})

export const LoginForm = () => {
    const { data: session, isPending, error } = authClient.useSession()
    const [isLoading, startTransition] = useTransition()
    const [showPassword, setShowPassword] = useState(false)
    const router = useRouter()
    console.log(session)
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            email: "",
            password: "",
        },
        mode: 'onBlur'
    })



    async function onSubmit(data: z.infer<typeof formSchema>) {
        try {
            startTransition(async () => {
                await authClient.signIn.email({
                    email: data.email,
                    password: data.password,
                }, {
                    onSuccess: ({ data }) => {
                        console.log(data)
                        toast.success("Logged in successfully")
                        form.reset()
                        router.push("/")
                    },
                    onError: ({ error }) => {
                        toast.error(error.message || "Failed to login")
                    }
                })
            })
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message || "Failed to login")
            }
        }
    }

    if (isPending) {
        return <div className="w-full h-screen flex items-center justify-center align-middle">
            <Loader2 className="w-4 h-4 animate-spin" />
        </div>
    }

    if (error) {
        return <div className="w-full h-screen flex items-center justify-center align-middle">
            <p className="text-sm text-muted-foreground">{error.message}</p>
        </div>
    }


    if (session) {
        return <div className="w-full max-w-md mx-auto h-screen flex flex-col items-center justify-center align-middle gap-4 bg-card ">
            <p className="text-sm text-muted-foreground">You are already logged in as {session.user?.name}</p>
            <Button variant="outline" size="sm" onClick={() => router.push("/")}>
                Go home
                <HomeIcon className="w-4 h-4 inline-end" />
            </Button>
            <LogoutBtn />
        </div>

    }


    return (
        <Card className="w-full max-w-lg mx-auto">
            <CardHeader>
                <CardTitle className="text-2xl font-bold">Login</CardTitle>
                <CardDescription>
                    <p className="text-sm text-muted-foreground">Login to your account to continue.</p>
                </CardDescription>
            </CardHeader>
            <CardContent>

                <form id="form-login-form" className="w-full" onSubmit={form.handleSubmit(onSubmit)}>
                    <FieldGroup>
                        <Controller
                            name="email"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-login-form-title">
                                        Email
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-login-form-title"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Enter your email"
                                        autoComplete="off"
                                    />
                                    {fieldState.invalid && (
                                        <FieldError errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />
                        <Controller
                            name="password"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-login-form-description">
                                        Password
                                    </FieldLabel>
                                    <div className="relative">
                                        <Input
                                            {...field}
                                            id="form-login-form-password"
                                            aria-invalid={fieldState.invalid}
                                            placeholder="Enter your password"
                                            autoComplete="off"
                                            type={showPassword ? "text" : "password"}
                                            className="pr-8"
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            className="absolute top-1 right-1 text-muted-foreground"
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                            aria-pressed={showPassword}
                                            onClick={() => setShowPassword((current) => !current)}
                                        >
                                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                                        </Button>
                                    </div>
                                    <FieldDescription>
                                        Your password must be at least 8 characters long.
                                    </FieldDescription>
                                    {fieldState.invalid && (
                                        <FieldError errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />
                    </FieldGroup>
                </form>
            </CardContent>
            <CardFooter>
                <Field orientation="horizontal">
                    <Button type="button" variant="outline" onClick={() => form.reset()}>
                        Cancel
                        <XIcon className="w-4 h-4 inline-end" />
                    </Button>
                    <Button disabled={form.formState.isSubmitting || !form.formState.isValid} type="submit" form="form-login-form">
                        {form.formState.isSubmitting ? "Logging in..." : "Login"}
                        <LogInIcon className="w-4 h-4 inline-end" />
                    </Button>
                </Field>

            </CardFooter>
        </Card>
    )
}
