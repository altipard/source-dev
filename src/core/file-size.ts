/** See docs/saving.md for where these numbers come from. */
export const HEAVY_BYTES = 2 * 1024 * 1024
export const READ_ONLY_BYTES = 10 * 1024 * 1024

export type SizeVerdict = 'ok' | 'heavy' | 'read-only'

export function assessSize(bytes: number): SizeVerdict {
	if (bytes >= READ_ONLY_BYTES) {
		return 'read-only'
	}
	return bytes >= HEAVY_BYTES ? 'heavy' : 'ok'
}
