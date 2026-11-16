'use client'

import { api } from "@convex/_generated/api"
import { useMutation } from "convex/react"
import { Loader2, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import { useSyncExternalStore, useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { signOutWithShift } from "@/lib/sign-out-with-shift"

interface LogoutBtnProps {
    size?: "sm" | "lg" | "default" | "xs" | "icon" | "icon-xs" | "icon-sm" | "icon-lg"
}

const canIncludeText = (size: LogoutBtnProps["size"]) => {
    return size === "icon" || size === "icon-xs" || size === "icon-sm" || size === "icon-lg"
}

const subscribeNoop = () => () => { }

function LogoutBtnPlaceholder({ size = "default" }: LogoutBtnProps) {
    return (
        <Button
            size={size}
            variant="destructive"
            disabled
            aria-hidden
            tabIndex={-1}
            className="pointer-events-none invisible"
        >
            <LogOut className="h-4 w-4" />
            {canIncludeText(size) ? null : "Logout"}
        </Button>
    )
}

const LogoutBtn = ({ size = "default" }: LogoutBtnProps) => {
    const router = useRouter()
    const [isLoading, startTransition] = useTransition()
    const endShift = useMutation(api.lib.shifts.endShift)
    const { data: session, isPending, error } = authClient.useSession()
    const hydrated = useSyncExternalStore(subscribeNoop, () => true, () => false)

    const logout = () => {
        const displayName = session?.user?.name
        startTransition(async () => {
            try {
                await signOutWithShift(endShift, {
                    fetchOptions: {
                        onSuccess: () => {
                            toast.success(`Bye ${displayName ?? "there"}!`)
                            router.refresh()
                            router.replace("/login")
                        },
                        onError: ({ error: signOutError }) => {
                            toast.error(signOutError.message || "Failed to logout")
                        },
                    },
                })
            } catch (logoutError) {
                if (logoutError instanceof Error) {
                    toast.error(logoutError.message || "Failed to logout")
                }
            }
        })
    }

    if (!hydrated || isPending) {
        return <LogoutBtnPlaceholder size={size} />
    }

    if (!session || error) {
        return null
    }

    return (
        <Button size={size} variant="destructive" onClick={logout} disabled={isLoading}>
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
            {isLoading ? "Processing..." : canIncludeText(size) ? null : "Logout"}
        </Button>
    )
}

export default LogoutBtn
