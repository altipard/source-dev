import { describe, expect, it } from 'vitest'
import { saveShortcutLabel } from './options'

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
