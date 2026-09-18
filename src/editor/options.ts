/** Monaco defaults to 12px, Nextcloud's interface sits at 15px. */
export const FONT_SIZE = 14

/** Shown on the save button so the shortcut is learnt in passing. */
export function saveShortcutLabel(platform: string): string {
	return /mac/i.test(platform) ? '⌘S' : 'Ctrl+S'
}

/**
 * Tab indents inside the editor, so it does not move focus. Without this
 * sentence the editor is a keyboard trap. See docs/ui.md.
 */
export function tabFocusHint(platform: string): string {
	const key = /mac/i.test(platform) ? '⌘M' : 'Ctrl+M'
	return `Press ${key} to make the Tab key move focus out of the editor instead of indenting.`
}

/**
 * Monaco's accessible diff viewer reads one difference at a time. Without this
 * sentence nobody knows it exists. See docs/ui.md.
 */
export function diffNavigationHint(): string {
	return 'Press F7 to read the next difference and Shift+F7 for the previous one.'
}
