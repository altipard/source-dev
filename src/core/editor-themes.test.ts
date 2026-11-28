import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, EDITOR_THEMES, findTheme, resolveThemeChoice } from './editor-themes'
import { contrastRatio } from './theme'

const COLOR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/

describe('the editor theme catalogue', () => {
	it('gives every theme a distinct id the server accepts', () => {
		const ids = EDITOR_THEMES.map((theme) => theme.id)
		expect(new Set(ids).size).toBe(ids.length)
		for (const id of [DEFAULT_THEME, ...ids]) {
			expect(id).toMatch(/^[a-z0-9-]{1,40}$/)
		}
	})

	it('keeps following Nextcloud as an id of its own, not a theme in the list', () => {
		expect(findTheme(DEFAULT_THEME)).toBeNull()
	})

	it('holds only colours Monaco can parse, since a bad one takes the editor down', () => {
		for (const theme of EDITOR_THEMES) {
			const { tokens, ...surfaces } = theme
			for (const [key, value] of Object.entries(surfaces)) {
				if (['id', 'label', 'source'].includes(key)) continue
				expect(value, `${theme.id}.${key}`).toMatch(COLOR)
			}
			for (const [role, style] of Object.entries(tokens)) {
				const color = typeof style === 'string' ? style : style.color
				expect(color, `${theme.id}.tokens.${role}`).toMatch(/^#[0-9a-f]{6}$/)
			}
		}
	})

	it('ships no theme whose plain text misses WCAG AA on its own background', () => {
		for (const theme of EDITOR_THEMES) {
			expect(contrastRatio(theme.foreground, theme.background), theme.id).toBeGreaterThanOrEqual(4.5)
		}
	})

	it('names the exact upstream file every palette was taken from', () => {
		for (const theme of EDITOR_THEMES) {
			expect(theme.source, theme.id).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}\//)
		}
	})
})

describe('resolveThemeChoice', () => {
	it('keeps a theme that exists', () => {
		expect(resolveThemeChoice('dracula')).toBe('dracula')
	})

	it('falls back to following Nextcloud for nothing stored or a theme since removed', () => {
		expect(resolveThemeChoice('')).toBe(DEFAULT_THEME)
		expect(resolveThemeChoice('solarized-light')).toBe(DEFAULT_THEME)
	})
})
