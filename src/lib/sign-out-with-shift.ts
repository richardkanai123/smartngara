type EmptyArgsMutation = (args: Record<string, never>) => Promise<unknown>

type SignOutOptions = Parameters<
	typeof import("@/lib/auth-client").authClient.signOut
>[0]

const END_SHIFT_ATTEMPTS = 2

export async function endShiftBeforeSignOut(endShift: EmptyArgsMutation): Promise<void> {
	for (let attempt = 0; attempt < END_SHIFT_ATTEMPTS; attempt++) {
		try {
			await endShift({})
			return
		} catch {
			if (attempt < END_SHIFT_ATTEMPTS - 1) {
				await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)))
			}
		}
	}
}

export async function signOutWithShift(
	endShift: EmptyArgsMutation,
	signOutOptions?: SignOutOptions,
): Promise<void> {
	await endShiftBeforeSignOut(endShift)
	const { authClient } = await import("@/lib/auth-client")
	await authClient.signOut(signOutOptions)
}
