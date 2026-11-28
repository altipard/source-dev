import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME } from '../core/editor-themes'
import { themeGroups } from './settings-panel'

describe('themeGroups', () => {
	it('offers following Nextcloud first, on its own', () => {
		const [first] = themeGroups()
		expect(first).toEqual({ label: null, options: [{ value: DEFAULT_THEME, label: 'Like Nextcloud' }] })
	})

	it('sorts the themes into dark and light by their background, not their name', () => {
		const groups = themeGroups()
		const dark = groups.find((group) => group.label === 'Dark')?.options.map((option) => option.value)
		const light = groups.find((group) => group.label === 'Light')?.options.map((option) => option.value)
		expect(dark).toContain('dracula')
		// Upstream declares Tokyo Night Light as a dark theme.
		expect(light).toContain('tokyo-night-light')
		expect(dark).not.toContain('tokyo-night-light')
	})
})
