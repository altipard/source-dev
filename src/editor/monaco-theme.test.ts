import { describe, expect, it } from 'vitest'
import { DEFAULT_THEME, type EditorTheme } from '../core/editor-themes'
import { editorThemeFor, monacoThemeFor } from './monaco-theme'

const DARK: EditorTheme = {
	id: 'test-dark',
	label: 'Test Dark',
	source: 'https://github.com/example/theme/blob/0000000000000000000000000000000000000000/theme.json',
	background: '#282a36',
	foreground: '#f8f8f2',
	selection: '#44475a80',
	tokens: {
		comment: { color: '#6272a4', fontStyle: 'italic' },
		keyword: '#ff79c6',
		tag: '#ff79c6',
		property: '#8be9fd',
	},
}

const ruleFor = (theme: ReturnType<typeof monacoThemeFor>, token: string) =>
	theme.rules.find((rule) => rule.token === token)

describe('monacoThemeFor', () => {
	it('builds on the dark or light base according to the background', () => {
		expect(monacoThemeFor(DARK).base).toBe('vs-dark')
		expect(monacoThemeFor({ ...DARK, background: '#fafafa', foreground: '#383a42' }).base).toBe('vs')
	})

	it('inherits nothing, so no colour of Monaco’s own theme leaks into the palette', () => {
		const theme = monacoThemeFor(DARK)
		expect(theme.inherit).toBe(false)
		expect(ruleFor(theme, '')).toEqual({ token: '', foreground: 'f8f8f2', background: '282a36' })
	})

	it('maps the roles onto Monaco’s token names, keeping the font style', () => {
		const theme = monacoThemeFor(DARK)
		expect(ruleFor(theme, 'comment')).toEqual({ token: 'comment', foreground: '6272a4', fontStyle: 'italic' })
		expect(ruleFor(theme, 'keyword')).toEqual({ token: 'keyword', foreground: 'ff79c6' })
	})

	it('colours YAML and JSON keys the way VS Code does', () => {
		const theme = monacoThemeFor(DARK)
		// Monaco tokenises a YAML key as "type"; VS Code scopes it as a tag.
		expect(ruleFor(theme, 'type.yaml')?.foreground).toBe('ff79c6')
		expect(ruleFor(theme, 'string.key.json')?.foreground).toBe('8be9fd')
	})

	it('leaves a role the theme does not define to the plain text colour', () => {
		expect(ruleFor(monacoThemeFor(DARK), 'regexp')).toBeUndefined()
	})

	it('sets only the surface colours the theme defines', () => {
		const { colors } = monacoThemeFor(DARK)
		expect(colors['editor.background']).toBe('#282a36')
		expect(colors['editor.selectionBackground']).toBe('#44475a80')
		expect(colors).not.toHaveProperty('editor.lineHighlightBackground')
	})
})

describe('editorThemeFor', () => {
	const lightHost = { background: '#ffffff', foreground: '#222222' }
	const darkHost = { background: '#171717', foreground: '#ebebeb' }

	it('follows Nextcloud’s colours by default', () => {
		const theme = editorThemeFor(DEFAULT_THEME, darkHost)
		expect(typeof theme).not.toBe('string')
		expect(typeof theme === 'string' ? null : theme.colors['editor.background']).toBe('#171717')
	})

	it('falls back to Monaco’s own theme when Nextcloud’s colours cannot be read', () => {
		expect(editorThemeFor(DEFAULT_THEME, { background: '', foreground: '' })).toBe('vs')
	})

	it('ignores Nextcloud switching between light and dark once a theme is chosen', () => {
		expect(editorThemeFor('dracula', lightHost)).toEqual(editorThemeFor('dracula', darkHost))
	})

	it('treats an unknown choice as following Nextcloud', () => {
		expect(editorThemeFor('gone', darkHost)).toEqual(editorThemeFor(DEFAULT_THEME, darkHost))
	})
})
