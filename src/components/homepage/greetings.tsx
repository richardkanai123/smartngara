'use client'

import { UnAuthed } from "@/components/auth/un-authed"
import { authClient } from "@/lib/auth-client"
import { api } from "@convex/_generated/api"
import { useQuery } from "convex/react"
import Link from "next/link"

const Greetings = () => {

    const { data: session, isPending } = authClient.useSession()

    if (isPending) {
        return <div>Loading...</div>
    }

    if (!session) {

        return (
            <>
                <Link href="/login">Login</Link>
                <Link href="/register">Register</Link>
            </>
        )
    }

    const user = session.user

    return (
        <div>Greetings {user.name}</div>
    )
}

export default Greetings