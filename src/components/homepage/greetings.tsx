'use client'

import { UnAuthed } from "@/components/auth/un-authed"
import { api } from "@convex/_generated/api"
import { useQuery } from "convex/react"

const Greetings = () => {
    const user = useQuery(api.auth.getCurrentUser)
    if (user === undefined) {
        return <div>Loading...</div>;
    }
    if (user === null) {
        return (
            <div className="px-4 py-6 overflow-x-hidden">
                <UnAuthed />
            </div>
        )
    }

    return (
        <div>Greetings {user.name}</div>
    )
}

export default Greetings