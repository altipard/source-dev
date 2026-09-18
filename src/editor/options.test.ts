import { describe, expect, it } from 'vitest'
import { diffNavigationHint, saveShortcutLabel, tabFocusHint } from './options'

describe('saveShortcutLabel', () => {
	it('uses the command key on a Mac', () => {
		expect(saveShortcutLabel('MacIntel')).toBe('⌘S')
	})

	it('uses Ctrl everywhere else', () => {
		expect(saveShortcutLabel('Win32')).toBe('Ctrl+S')
		expect(saveShortcutLabel('Linux x86_64')).toBe('Ctrl+S')
	})

	it('falls back to Ctrl when the platform is unknown', () => {
		expect(saveShortcutLabel('')).toBe('Ctrl+S')
	})
})

describe('tabFocusHint', () => {
	it('names the platform key, because a wrong key is worse than none', () => {
		expect(tabFocusHint('MacIntel')).toContain('⌘M')
		expect(tabFocusHint('Win32')).toContain('Ctrl+M')
	})

	it('says what the shortcut does, not just what it is', () => {
		expect(tabFocusHint('Win32')).toMatch(/tab/i)
		expect(tabFocusHint('Win32')).toMatch(/focus/i)
	})
})

describe('diffNavigationHint', () => {
	it('names both directions, because stepping back matters as much', () => {
		expect(diffNavigationHint()).toContain('F7')
		expect(diffNavigationHint()).toMatch(/shift/i)
	})

	it('says what it is for, not just which key', () => {
		expect(diffNavigationHint()).toMatch(/difference/i)
	})
})
