"use client"

import { useEffect } from "react"

import { AppError } from "@/components/app-error"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return <AppError onRetry={reset} />
}
