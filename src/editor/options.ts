/** Monaco defaults to 12px, Nextcloud's interface sits at 15px. */
export const FONT_SIZE = 14

/** Shown on the save button so the shortcut is learnt in passing. */
export function saveShortcutLabel(platform: string): string {
	return /mac/i.test(platform) ? '⌘S' : 'Ctrl+S'
}
