import * as monaco from 'monaco-editor'
import { normalizeColor, themeKindFor } from '../core/theme'
import type { HostColors } from '../host/nextcloud/theme'

const NAME = 'source'

/**
 * Monaco's own themes come with their own background, which sits as a bright
 * rectangle inside a dark instance. Only the two surface colours are taken
 * over; the syntax palette stays Monaco's.
 */
export function applyTheme(colors: HostColors): void {
	const kind = themeKindFor(colors.background)
	const background = normalizeColor(colors.background)
	const foreground = normalizeColor(colors.foreground)

	if (background === null || foreground === null) {
		monaco.editor.setTheme(kind === 'dark' ? 'vs-dark' : 'vs')
		return
	}

	monaco.editor.defineTheme(NAME, {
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
	})
	monaco.editor.setTheme(NAME)
}
