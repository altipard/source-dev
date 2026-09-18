import { describe, expect, it } from 'vitest'
import { type LineChange, summariseChanges } from './diff-summary'

const change = (o: [number, number], m: [number, number]): LineChange => ({
	originalStartLineNumber: o[0],
	originalEndLineNumber: o[1],
	modifiedStartLineNumber: m[0],
	modifiedEndLineNumber: m[1],
})

describe('summariseChanges', () => {
	it('says plainly when nothing differs', () => {
		expect(summariseChanges([])).toMatch(/identical/i)
	})

	it('counts lines that exist only in your version', () => {
		// Monaco reports a pure insertion with originalEndLineNumber 0.
		expect(summariseChanges([change([7, 0], [8, 9])])).toBe('2 lines added, none removed.')
	})

	it('counts lines that exist only on the server', () => {
		expect(summariseChanges([change([3, 3], [2, 0])])).toBe('none added, 1 line removed.')
	})

	it('counts a replacement on both sides', () => {
		expect(summariseChanges([change([3, 4], [3, 3])])).toBe('1 line added, 2 lines removed.')
	})

	it('adds up several changes', () => {
		expect(summariseChanges([change([1, 0], [1, 1]), change([5, 6], [6, 0])])).toBe('1 line added, 2 lines removed.')
	})

	it('uses the singular where it belongs, because the text is read aloud', () => {
		expect(summariseChanges([change([1, 0], [1, 1])])).toContain('1 line added')
		expect(summariseChanges([change([1, 0], [1, 2])])).toContain('2 lines added')
	})
})
