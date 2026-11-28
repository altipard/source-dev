import * as monaco from './monaco'
import { editorThemeFor } from './monaco-theme'
import type { HostColors } from '../host/nextcloud/theme'

const NAME = 'source'

export function applyTheme(choice: string, host: HostColors): void {
	const theme = editorThemeFor(choice, host)
	if (typeof theme === 'string') {
		monaco.editor.setTheme(theme)
		return
	}

	monaco.editor.defineTheme(NAME, theme)
	monaco.editor.setTheme(NAME)
}
