"use client"

import { CircleAlert } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import Link from "next/link"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "cn"

const DEFAULT_MESSAGE = "Something went wrong."

export type AppErrorProps = {
  message?: string
  onRetry?: () => void
  className?: string
}

export function AppError({
  message = DEFAULT_MESSAGE,
  onRetry,
  className,
}: AppErrorProps) {
  const reduceMotion = useReducedMotion()
  const resolvedMessage = message.trim() || DEFAULT_MESSAGE

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-xl items-center justify-center overflow-x-hidden px-4 py-6 sm:py-10",
        className,
      )}
      role="alert"
    >
      <motion.div
        className="w-full overflow-hidden bg-card text-card-foreground ring-1 ring-foreground/10"
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="flex items-center gap-3 border-b border-border bg-[color-mix(in_oklch,var(--destructive)_12%,var(--muted))] px-5 py-4 sm:px-8">
          <CircleAlert className="size-5 shrink-0 text-destructive" aria-hidden />
          <p className="font-heading text-lg tracking-tight text-foreground">Error</p>
        </div>
        <div className="min-w-0 px-5 py-6 sm:px-8 md:px-10 md:py-10">
          <h1 className="font-heading text-2xl tracking-tight text-foreground">
            {resolvedMessage}
          </h1>
          <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">
            Try again, or return home.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {onRetry ? (
              <Button
                type="button"
                className="h-11 px-4 text-sm uppercase tracking-wide active:scale-[0.98]"
                onClick={onRetry}
              >
                Try again
              </Button>
            ) : null}
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: onRetry ? "outline" : "default" }),
                "h-11 px-4 text-sm uppercase tracking-wide active:scale-[0.98]",
              )}
            >
              Home
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
