/**
 * Client-safe role types for the Next.js app.
 * Server-side auth helpers live in `convex/lib/authHelpers.ts`.
 */
export type AppRole = "admin" | "client" | "courier" | "staff";

export const APP_ROLES: readonly AppRole[] = [
	"admin",
	"client",
	"courier",
	"staff",
] as const;
