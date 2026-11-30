type EmptyArgsMutation = (args: Record<string, never>) => Promise<unknown>

const START_SHIFT_ATTEMPTS = 3

export async function startShiftWithRetry(
	startShift: EmptyArgsMutation,
): Promise<unknown | null> {
	for (let attempt = 0; attempt < START_SHIFT_ATTEMPTS; attempt++) {
		try {
			return await startShift({})
		} catch {
			if (attempt < START_SHIFT_ATTEMPTS - 1) {
				await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)))
			}
		}
	}
	return null
}

export function shiftStartSucceeded(result: unknown): boolean {
	return (
		typeof result === "object" &&
		result !== null &&
		"started" in result &&
		(result as { started?: boolean }).started === true
	)
}
