import { describe, expect, it } from 'vitest'
import { normalizeVersion } from './file-version'

describe('normalizeVersion', () => {
	it('keeps a plain entity tag as it is', () => {
		expect(normalizeVersion('"fec804b345285a507b408732226e2f9c"')).toBe('"fec804b345285a507b408732226e2f9c"')
	})

	it('drops the suffix that mod_deflate appends to compressed responses', () => {
		// Sent back unchanged it yields 412 on every save. See docs/saving.md.
		expect(normalizeVersion('"fec804b345285a507b408732226e2f9c-gzip"')).toBe('"fec804b345285a507b408732226e2f9c"')
	})

	it('drops the weak marker, which If-Match never matches', () => {
		expect(normalizeVersion('W/"abc123"')).toBe('"abc123"')
		expect(normalizeVersion('W/"abc123-gzip"')).toBe('"abc123"')
	})

	it('refuses a missing version instead of saving unprotected', () => {
		expect(() => normalizeVersion(null)).toThrow(/version/i)
		expect(() => normalizeVersion('')).toThrow(/version/i)
	})

	it('leaves a suffix alone that only looks like the compression marker', () => {
		expect(normalizeVersion('"report-gzip-2024"')).toBe('"report-gzip-2024"')
	})
})
