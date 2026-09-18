import { describe, expect, it } from 'vitest'
import { type Status, statusLabel, statusTone } from './status'

describe('statusLabel', () => {
	it('names every state it can be in', () => {
		const all: Status[] = [
			{ kind: 'loading' },
			{ kind: 'clean' },
			{ kind: 'dirty' },
			{ kind: 'saving' },
			{ kind: 'conflict' },
			{ kind: 'failed', message: 'HTTP 507' },
		]
		for (const status of all) {
			expect(statusLabel(status), status.kind).toMatch(/\S/)
		}
	})

	it('says plainly that a conflict cost nothing', () => {
		expect(statusLabel({ kind: 'conflict' })).toMatch(/nothing was overwritten/i)
	})

	it('carries the reason a save failed instead of swallowing it', () => {
		expect(statusLabel({ kind: 'failed', message: 'HTTP 507' })).toContain('HTTP 507')
	})
})

describe('statusTone', () => {
	it('sets a failure apart from an ordinary state', () => {
		expect(statusTone({ kind: 'failed', message: 'x' })).toBe('warning')
		expect(statusTone({ kind: 'conflict' })).toBe('warning')
		expect(statusTone({ kind: 'clean' })).toBe('neutral')
	})
})
