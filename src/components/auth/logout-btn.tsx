'use client'

import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"
import { Loader2, LogOut } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { toast } from "sonner"

interface LogoutBtnProps {
    size?: "sm" | "lg" | "default" | "xs" | "icon" | "icon-xs" | "icon-sm" | "icon-lg"
}

const canIncludeText = (size: LogoutBtnProps["size"]) => {
    return size === "icon" || size === "icon-xs" || size === "icon-sm" || size === "icon-lg"
}

const LogoutBtn = ({ size = "default" }: LogoutBtnProps) => {
    const router = useRouter()
    const [isLoading, startTransition] = useTransition()
    const { data: session, isPending, error } = authClient.useSession()
    const logout = async () => {
        try {
            startTransition(async () => {
                await authClient.signOut({
                    fetchOptions: {
                        onSuccess: () => {
                            toast.success(`Bye ${session?.user?.name}!`)
                            router.refresh()
                            router.replace("/login")
                        },
                        onError: ({ error }) => {
                            toast.error(error.message || "Failed to logout")
                        }
                    }
                })
            })
        } catch (error) {
            if (error instanceof Error) {
                toast.error(error.message || "Failed to logout")
            }
        }
    }

    if (!session || isPending || error) {
        return null
    }

    return (
        <Button size={size} variant="destructive" onClick={() => logout()} disabled={isLoading}>
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}

            {
                isLoading ? "Processing..." : canIncludeText(size) ? null : "Logout"
            }
        </Button>
    )
}

export default LogoutBtn