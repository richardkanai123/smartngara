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

export const APP_ROLE_LABELS: Record<AppRole, string> = {
	admin: "Admin",
	client: "Client",
	courier: "Courier",
	staff: "Staff",
}

export function formatAppRole(role: string | null | undefined): string {
	if (role && role in APP_ROLE_LABELS) {
		return APP_ROLE_LABELS[role as AppRole]
	}
	return "Member"
}
