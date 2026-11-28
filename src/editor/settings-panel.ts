import { DEFAULT_THEME, EDITOR_THEMES } from '../core/editor-themes'
import { themeKindFor } from '../core/theme'

export interface ThemeGroup {
	label: string | null
	options: Array<{ value: string; label: string }>
}

export function themeGroups(): ThemeGroup[] {
	const of = (kind: 'dark' | 'light') =>
		EDITOR_THEMES.filter((theme) => themeKindFor(theme.background) === kind).map((theme) => ({
			value: theme.id,
			label: theme.label,
		}))

	return [
		{ label: null, options: [{ value: DEFAULT_THEME, label: 'Like Nextcloud' }] },
		{ label: 'Dark', options: of('dark') },
		{ label: 'Light', options: of('light') },
	]
}

export interface SettingsPanelOptions {
	theme: string
	/** Applies at once: the choice is judged by looking at it. */
	chooseTheme(id: string): void
	saveTheme(id: string): Promise<void>
}

function requireIn<T extends HTMLElement>(dialog: HTMLDialogElement, selector: string): T {
	const element = dialog.querySelector<T>(selector)
	if (element === null) {
		throw new Error(`Source: the settings dialog has no ${selector}`)
	}
	return element
}

/** Same native dialog and the same two Nextcloud traps as the leave prompt; see docs/ui.md. */
export function createSettingsPanel(dialog: HTMLDialogElement, options: SettingsPanelOptions): { open(): void } {
	const select = requireIn<HTMLSelectElement>(dialog, '#source-theme')
	const status = requireIn<HTMLElement>(dialog, '#source-settings-status')
	const close = requireIn<HTMLButtonElement>(dialog, '#source-settings-close')

	requireIn(dialog, '#source-settings-title').textContent = 'Settings'
	requireIn(dialog, '#source-theme-label').textContent = 'Color theme'
	close.textContent = 'Close'

	for (const group of themeGroups()) {
		const parent = group.label === null ? select : select.appendChild(document.createElement('optgroup'))
		if (parent instanceof HTMLOptGroupElement) {
			parent.label = group.label ?? ''
		}
		for (const option of group.options) {
			parent.appendChild(new Option(option.label, option.value))
		}
	}
	select.value = options.theme

	select.addEventListener('change', () => {
		const id = select.value
		options.chooseTheme(id)
		options.saveTheme(id).then(() => {
			status.textContent = ''
		}, () => {
			status.textContent = 'Could not save the theme. It stays until you leave this page.'
		})
	})

	close.addEventListener('click', () => dialog.close())
	dialog.addEventListener('keydown', (event) => {
		if (event.key === 'Escape' && dialog.open) {
			event.stopPropagation()
			dialog.close()
		}
	})

	return {
		open(): void {
			const opener = document.activeElement
			dialog.addEventListener(
				'close',
				() => {
					const target = opener instanceof HTMLElement && opener.isConnected && opener !== document.body ? opener : null
					;(target ?? dialog.ownerDocument.getElementById('source-settings'))?.focus()
				},
				{ once: true },
			)
			// A failed save is reported late; keep it until a save succeeds.
			dialog.showModal()
			select.focus()
		},
	}
}
