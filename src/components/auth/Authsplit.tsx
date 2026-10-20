"use client"

import type { ReactNode } from "react"
import { motion, useReducedMotion } from "motion/react"

import { AuthBrandImage, authBrandEase } from "./auth-brand-image"

export const AuthSplit = ({
    children,
    description,
    brandImageSrc = "/lock.png",
}: {
    children: ReactNode
    description: string
    brandImageSrc?: string
}) => {
    const reduceMotion = useReducedMotion()

    return (
        <div className="w-full max-w-4xl">
            <div
                className="grid overflow-hidden bg-card text-card-foreground ring-1 ring-foreground/10 md:grid-cols-[17.5rem_minmax(0,1fr)]"
            >
                <aside
                    className="relative isolate min-w-0 overflow-hidden bg-[color-mix(in_oklch,var(--primary)_12%,var(--muted))] px-5 py-6 sm:px-6 md:flex md:min-h-[28rem] md:flex-col md:justify-between md:py-8"
                >
                    <AuthBrandImage variant="compact" src={brandImageSrc} />
                    <AuthBrandImage variant="featured" src={brandImageSrc} />
                    <motion.div
                        className="relative z-10 mt-4 min-w-0 md:mt-0"
                        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
                        transition={{ duration: 0.55, delay: 0.12, ease: authBrandEase }}
                    >
                        <h2 className="font-heading text-2xl tracking-tight text-foreground">Welcome</h2>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                    </motion.div>
                </aside>
                <div className="min-w-0 px-5 py-6 sm:px-8 md:px-10 md:py-10">{children}</div>
            </div>
        </div>
    )
}
