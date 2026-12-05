export function parseMoneyInput(raw: string): number | null {
	const trimmed = raw.trim()
	if (trimmed.length === 0) return 0
	const value = Number(trimmed)
	if (!Number.isFinite(value) || value < 0) return null
	return value
}