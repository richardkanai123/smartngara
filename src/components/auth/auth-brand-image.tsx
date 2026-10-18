"use client"

import Image from "next/image"
import { useCallback, useEffect } from "react"
import { motion, useAnimationControls, useReducedMotion } from "motion/react"

export const authBrandEase = [0.16, 1, 0.3, 1] as const

export type AuthBrandImageProps = {
    variant: "compact" | "featured"
    src?: string
    alt?: string
}

export function AuthBrandImage({
    variant,
    src = "/lock.png",
    alt = "Smart Ngara",
}: AuthBrandImageProps) {
    const reduceMotion = useReducedMotion()
    const isCompact = variant === "compact"
    const floatControls = useAnimationControls()

    const startFloat = useCallback(() => {
        if (reduceMotion) return

        const y = isCompact ? [0, -3, 0] : [0, -6, 0]
        void floatControls.start({
            y,
            transition: {
                duration: isCompact ? 4.5 : 5.5,
                repeat: Number.POSITIVE_INFINITY,
                ease: "easeInOut",
                delay: isCompact ? 0.15 : 0.35,
            },
        })
    }, [floatControls, isCompact, reduceMotion])

    useEffect(() => {
        startFloat()
    }, [startFloat])

    return (
        <motion.div
            className={
                isCompact
                    ? "relative z-10 md:hidden"
                    : "relative z-10 hidden flex-1 items-center justify-center py-2 md:flex"
            }
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
            animate={reduceMotion ? undefined : { opacity: 1, y: 0, scale: 1 }}
            transition={{
                duration: 0.7,
                ease: authBrandEase,
            }}
        >
            <motion.div
                className={
                    isCompact
                        ? "origin-left"
                        : "flex w-full max-w-[12.5rem] items-center justify-center origin-center"
                }
                animate={reduceMotion ? undefined : floatControls}
                onHoverStart={() => {
                    if (!reduceMotion) floatControls.stop()
                }}
                onHoverEnd={startFloat}
                whileHover={
                    reduceMotion
                        ? undefined
                        : {
                              scale: 1.02,
                              transition: { duration: 0.45, ease: authBrandEase },
                          }
                }
            >
                <Image
                    src={src}
                    alt={alt}
                    width={isCompact ? 200 : 240}
                    height={isCompact ? 80 : 240}
                    className={
                        isCompact
                            ? "h-12 w-auto max-w-full object-contain object-left"
                            : "h-auto w-full max-w-[12.5rem] object-contain"
                    }
                    priority
                />
            </motion.div>
        </motion.div>
    )
}
