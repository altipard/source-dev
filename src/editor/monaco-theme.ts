import type * as monaco from './monaco'
import { findTheme, type EditorTheme, type TokenRole } from '../core/editor-themes'
import { normalizeColor, themeKindFor } from '../core/theme'
import type { HostColors } from '../host/nextcloud/theme'

type ThemeData = monaco.editor.IStandaloneThemeData

/**
 * VS Code themes speak TextMate scopes, Monaco's tokenisers emit their own
 * names. This is the bridge; the reasoning per line is in docs/theme.md.
 */
const TOKENS: Record<TokenRole, string[]> = {
	comment: ['comment'],
	keyword: ['keyword'],
	string: ['string', 'attribute.value'],
	escape: ['string.escape'],
	number: ['number'],
	constant: ['constant', 'keyword.json', 'keyword.yaml'],
	type: ['type', 'type.identifier'],
	variable: ['variable', 'variable.predefined'],
	function: ['function'],
	tag: ['tag', 'metatag', 'type.yaml'],
	attribute: ['attribute.name'],
	property: ['string.key.json', 'key'],
	regexp: ['regexp'],
	operator: ['operator'],
}

const SURFACES: Array<[keyof EditorTheme, string]> = [
	['background', 'editor.background'],
	['foreground', 'editor.foreground'],
	['selection', 'editor.selectionBackground'],
	['lineHighlight', 'editor.lineHighlightBackground'],
	['cursor', 'editorCursor.foreground'],
	['lineNumber', 'editorLineNumber.foreground'],
	['lineNumberActive', 'editorLineNumber.activeForeground'],
	['widget', 'editorWidget.background'],
]

const bare = (color: string): string => color.replace('#', '')

export function monacoThemeFor(theme: EditorTheme): ThemeData {
	const rules: monaco.editor.ITokenThemeRule[] = [
		{ token: '', foreground: bare(theme.foreground), background: bare(theme.background) },
	]
	for (const [role, tokens] of Object.entries(TOKENS) as Array<[TokenRole, string[]]>) {
		const style = theme.tokens[role]
		if (style === undefined) {
			continue
		}
		const { color, fontStyle } = typeof style === 'string' ? { color: style, fontStyle: undefined } : style
		for (const token of tokens) {
			rules.push(fontStyle === undefined
				? { token, foreground: bare(color) }
				: { token, foreground: bare(color), fontStyle })
		}
	}

	const colors: Record<string, string> = {}
	for (const [key, name] of SURFACES) {
		const value = theme[key]
		if (typeof value === 'string') {
			colors[name] = value
		}
	}

	return {
		base: themeKindFor(theme.background) === 'dark' ? 'vs-dark' : 'vs',
		// Inheriting would let Monaco's own colours fill every token the
		// palette leaves out, and those were chosen for a different background.
		inherit: false,
		rules,
		colors,
	}
}

/**
 * Monaco's own themes come with their own background, which sits as a bright
 * rectangle inside a dark instance. Only the two surface colours are taken
 * over; the syntax palette stays Monaco's.
 */
function followHost(colors: HostColors): ThemeData | 'vs' | 'vs-dark' {
	const kind = themeKindFor(colors.background)
	const background = normalizeColor(colors.background)
	const foreground = normalizeColor(colors.foreground)

	if (background === null || foreground === null) {
		return kind === 'dark' ? 'vs-dark' : 'vs'
	}

	return {
		base: kind === 'dark' ? 'vs-dark' : 'vs',
		inherit: true,
		rules: [],
		colors: {
			'editor.background': background,
			'editor.foreground': foreground,
			'editorGutter.background': background,
			'editorLineNumber.foreground': foreground + '66',
			'editorLineNumber.activeForeground': foreground,
		},
	}
}

/** A chosen theme stays put when Nextcloud switches; only the default follows. */
export function editorThemeFor(choice: string, host: HostColors): ThemeData | 'vs' | 'vs-dark' {
	const theme = findTheme(choice)
	return theme === null ? followHost(host) : monacoThemeFor(theme)
}
