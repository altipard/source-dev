import { describe, expect, it } from 'vitest'
import { ConflictError, LockedError, isConflict, isLocked } from './file-store'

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

describe('LockedError', () => {
	it('is told apart from a conflict, because the remedy differs', () => {
		const locked = new LockedError('/a.yml')
		expect(isLocked(locked)).toBe(true)
		expect(isConflict(locked)).toBe(false)
	})

	it('survives an async boundary like any other typed failure', async () => {
		const thrown = await Promise.reject(new LockedError('/a.yml')).catch((e: unknown) => e)
		expect(isLocked(thrown)).toBe(true)
	})

	it('names the file nobody could write', () => {
		expect(new LockedError('/admin/test.py').path).toBe('/admin/test.py')
	})
})
