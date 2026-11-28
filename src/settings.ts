import { DEFAULT_THEME, EDITOR_THEMES, resolveThemeChoice } from './core/editor-themes'
import { readSession } from './host/nextcloud/session'
import { createSettingsStore, readSettings } from './host/nextcloud/settings'
import { themeGroups } from './editor/settings-panel'
import './settings/settings.css'

function requireElement<T extends HTMLElement = HTMLElement>(id: string): T {
	const element = document.getElementById(id)
	if (element === null) {
		throw new Error(`Source: #${id} is missing from the settings page`)
	}
	return element as T
}

const select = requireElement<HTMLSelectElement>('source-theme')
const status = requireElement('source-settings-status')
const preview = requireElement('source-theme-preview')

requireElement('source-settings-title').textContent = 'Source'
requireElement('source-settings-hint').textContent = 'Applies to the code editor. Stored with your account, so every device gets the same.'
requireElement('source-theme-label').textContent = 'Editor color theme'

for (const group of themeGroups()) {
	const parent = group.label === null ? select : select.appendChild(document.createElement('optgroup'))
	if (parent instanceof HTMLOptGroupElement) {
		parent.label = group.label ?? ''
	}
	for (const option of group.options) {
		parent.appendChild(new Option(option.label, option.value))
	}
}

/** The editor is a page away, so a swatch stands in for looking at it. */
function showPreview(id: string): void {
	const theme = EDITOR_THEMES.find((candidate) => candidate.id === id)
	preview.hidden = id === DEFAULT_THEME || theme === undefined
	if (theme === undefined) {
		return
	}
	const color = (style: unknown): string =>
		typeof style === 'string' ? style : ((style as { color?: string } | undefined)?.color ?? theme.foreground)
	preview.style.background = theme.background
	preview.style.color = theme.foreground
	preview.replaceChildren(
		...[
			['keyword', 'const '],
			['variable', 'greeting'],
			['operator', ' = '],
			['string', "'hello'"],
			['comment', ' // preview'],
		].map(([role, text]) => {
			const span = document.createElement('span')
			span.textContent = text
			span.style.color = color(theme.tokens[role as keyof typeof theme.tokens])
			return span
		}),
	)
}

const store = createSettingsStore(readSession(), (url) => OC.generateUrl(url))
select.value = resolveThemeChoice(readSettings().theme)
showPreview(select.value)

select.addEventListener('change', () => {
	const id = select.value
	showPreview(id)
	status.textContent = 'Saving…'
	store.saveSoon('theme', id).then(
		() => {
			status.textContent = 'Saved'
		},
		() => {
			status.textContent = 'Could not save the theme.'
		},
	)
})
