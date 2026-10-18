"use client"
import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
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
import { EyeIcon, EyeOffIcon, LogInIcon, XIcon } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { useRouter } from "next/navigation"

const formSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.email("Invalid email address"),
    phone: z.string().regex(PHONE_REGEX, "Invalid phone number"),
    password: z.string().min(6, "Password must be at least 6 characters.").regex(PASSWORD_REGEX, "Password must contain at least one uppercase letter, one lowercase letter, and one number"),
    confirmPassword: z.string().min(6, "Password must be at least 6 characters.").regex(PASSWORD_REGEX, "Password must contain at least one uppercase letter, one lowercase letter, and one number"),
}).refine(data => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
})

export const CreateUserForm = () => {
    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
            phone: "",
        },
        mode: 'onChange'
    })
    const [showPassword, setShowPassword] = useState(false)
    const router = useRouter()

    async function onSubmit(data: z.infer<typeof formSchema>) {
        try {

            await authClient.signUp.email({
                name: data.name,
                email: data.email,
                password: data.password,
                phoneNumber: data.phone,
            }, {
                onSuccess: () => {
                    toast.success("User created successfully")
                    form.reset()
                    router.push("/onboarding")
                },
                onError: ({ error }) => {
                    toast.error(error.message || "An error occurred while creating the user")
                }
            })
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message || "An error occurred while creating the user")
            } else {
                toast.error("An unknown error occurred while creating the user")
            }
        }
    }

    return (
        <div className="w-full md:max-w-xl bg-linear-to-b from-card to-primary/10 border-none ring-0 shadow-2xl rounded-lg px-4 py-6">
            <div className="p-4">
                <div className="text-2xl font-bold">Create User</div>
                <div className="text-sm text-muted-foreground">
                    <p className="text-sm text-muted-foreground">Create a new user account to continue.</p>
                </div>
            </div>
            <div className="w-full">

                <form id="form-create-user-form" onSubmit={form.handleSubmit(onSubmit)} className="w-full">
                    <FieldGroup className="space-y-4 text-lg w-full">
                        <Controller
                            name="name"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel className="text-lg" htmlFor="form-create-user-form-name">
                                        Name
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-form-name"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Enter your name"
                                        autoComplete="off"
                                        className="h-10 text-base"
                                    />
                                    {fieldState.invalid && (
                                        <FieldError errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />

                        <Controller
                            name="email"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel className="text-lg" htmlFor="form-create-user-form-email">
                                        Email <span className="text-xs text-muted-foreground">This will be used to login to your account.</span>
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-form-email"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Enter your email"
                                        autoComplete="off"
                                        type="email"
                                        className="h-10 text-base"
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
                                    <FieldLabel className="text-lg" htmlFor="form-create-user-form-phone">
                                        Phone <span className="text-xs text-muted-foreground">This will be used to login to your account.</span>
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-form-phone"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="0712345678"
                                        autoComplete="off"
                                        type="tel"
                                        className="h-10 text-base"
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
                                    <FieldLabel className="text-lg" htmlFor="form-create-user-form-password">
                                        Password
                                    </FieldLabel>
                                    <div className="relative">
                                        <Input
                                            {...field}
                                            id="form-create-user-form-password"
                                            aria-invalid={fieldState.invalid}
                                            placeholder="********"
                                            autoComplete="off"
                                            type={showPassword ? "text" : "password"}
                                            className="pr-8 h-10 text-base"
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
                                        Your password must be at least 6 characters long.
                                    </FieldDescription>
                                    {fieldState.invalid && (
                                        <FieldError errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />

                        <Controller
                            name="confirmPassword"
                            control={form.control}
                            render={({ field, fieldState }) => (
                                <Field data-invalid={fieldState.invalid}>
                                    <FieldLabel className="text-lg" htmlFor="form-create-user-form-confirm-password">
                                        Confirm Password
                                    </FieldLabel>
                                    <Input
                                        {...field}
                                        id="form-create-user-form-confirm-password"
                                        aria-invalid={fieldState.invalid}
                                        placeholder="Confirm your password"
                                        autoComplete="off"
                                        type="password"
                                        className="h-10 text-base"
                                    />
                                    {fieldState.invalid && (
                                        <FieldError errors={[fieldState.error]} />
                                    )}
                                </Field>
                            )}
                        />
                    </FieldGroup>
                </form>
            </div>
            <div className="w-full flex items-center justify-center mt-4 border-t border-gray-500/10 pt-4">
                <Field orientation="horizontal">
                    <Button type="button" variant="outline" onClick={() => form.reset()} className="h-10 text-base">
                        Cancel
                        <XIcon className="  inline-end" />
                    </Button>
                    <Button disabled={form.formState.isSubmitting || !form.formState.isValid} type="submit" form="form-create-user-form" className="h-10 text-base">
                        {form.formState.isSubmitting ? "Creating user..." : "Create User"}
                        <LogInIcon className=" inline-end" />
                    </Button>
                </Field>
            </div>
        </div>
    )
}
