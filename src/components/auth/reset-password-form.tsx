"use client"

import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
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
import { AuthSplit } from "./Authsplit"

const formSchema = z.object({
    email: z.email("Invalid email address"),
    password: z.string().min(8, "Password must be at least 8 characters."),
})

const inputClassName =
    "h-11 border-transparent bg-muted px-3 text-sm text-foreground md:text-sm dark:bg-muted"

export const ResetPasswordForm = () => {
    const [showPassword, setShowPassword] = useState(false)
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            email: "",
            password: "",
        },
        mode: "onChange",
    })

    function onSubmit(data: z.infer<typeof formSchema>) {
        toast("You submitted the following values:", {
            description: (
                <pre className="mt-2 w-xs overflow-x-auto rounded-md bg-code p-4 text-code-foreground">
                    <code>{JSON.stringify(data, null, 2)}</code>
                </pre>
            ),
            position: "bottom-right",
            classNames: {
                content: "flex flex-col gap-2",
            },
            style: {
                "--border-radius": "calc(var(--radius)  + 4px)",
            } as React.CSSProperties,
        })
    }

    return (
        <AuthSplit description="Set a new password and get back into your account.">
            <div className="flex flex-col gap-6">
                <div>
                    <h1 className="font-heading text-2xl tracking-tight text-foreground">
                        Reset password
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Remember your password?{" "}
                        <Link href="/login" className="text-primary underline-offset-4 hover:underline">
                            Sign in
                        </Link>
                        .
                    </p>
                </div>

                <form
                    id="form-reset-password-form"
                    className="w-full"
                    onSubmit={form.handleSubmit(onSubmit)}
                >
                    <FieldGroup>
                        <Controller
                            name="email"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel htmlFor="form-reset-password-form-email">Email</FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-reset-password-form-email"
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
                                    <FieldLabel htmlFor="form-reset-password-form-password">
                                        New password
                                    </FieldLabel>
                                    <div className="relative">
                                        <Input
                                            {...field}
                                            id="form-reset-password-form-password"
                                            aria-invalid={fieldState.invalid}
                                            placeholder="Enter your new password"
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
                                    <FieldDescription>At least 8 characters.</FieldDescription>
                                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                                </Field>
                            )}
                        />
                    </FieldGroup>
                </form>

                <div className="flex flex-col gap-2">
                    <Button
                        disabled={form.formState.isSubmitting || !form.formState.isValid}
                        type="submit"
                        form="form-reset-password-form"
                        className="h-11 w-full text-sm uppercase tracking-wide"
                    >
                        {form.formState.isSubmitting ? "Resetting password" : "Reset password"}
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
