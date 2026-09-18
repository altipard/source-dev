import { describe, expect, it } from 'vitest'
import { ConflictError, isConflict } from './file-store'

describe('ConflictError', () => {
	it('is recognisable after crossing an async boundary', async () => {
		const thrown = await Promise.reject(new ConflictError('/a.yml')).catch((error: unknown) => error)
		expect(isConflict(thrown)).toBe(true)
	})

	it('does not mistake an ordinary failure for a conflict', () => {
		expect(isConflict(new Error('network down'))).toBe(false)
	})

	it('names the file it could not write', () => {
		expect(new ConflictError('/admin/docker-compose.yml').path).toBe('/admin/docker-compose.yml')
	})
})
