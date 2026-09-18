import { describe, expect, it } from 'vitest'
import { HEAVY_BYTES, READ_ONLY_BYTES, assessSize } from './file-size'

describe('assessSize', () => {
	it('lets an ordinary configuration file through without comment', () => {
		expect(assessSize(4_000)).toBe('ok')
	})

	it('warns once a file is large enough to be felt', () => {
		expect(assessSize(HEAVY_BYTES)).toBe('heavy')
	})

	it('opens a file read-only rather than refusing it outright', () => {
		// A log nobody can open is worse than one they cannot edit.
		expect(assessSize(READ_ONLY_BYTES)).toBe('read-only')
	})

	it('treats the thresholds as inclusive lower bounds', () => {
		expect(assessSize(HEAVY_BYTES - 1)).toBe('ok')
		expect(assessSize(READ_ONLY_BYTES - 1)).toBe('heavy')
	})
})
