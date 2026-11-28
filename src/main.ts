import * as monaco from './editor/monaco'
import { type Conflict, EditorDocument } from './core/editor-document'
import { resolveThemeChoice } from './core/editor-themes'
import { assessSize } from './core/file-size'
import { isConflict, isLocked } from './core/file-store'
import { resolveLanguage } from './core/language-registry'
import { fileNameOf, parentDirectory } from './core/paths'
import { pathFromLocation, readSession } from './host/nextcloud/session'
import { createSettingsStore, readSettings } from './host/nextcloud/settings'
import { createWebdavFileStore } from './host/nextcloud/webdav-file-store'
import { readHostColors, onThemeChange } from './host/nextcloud/theme'
import { createConflictPanel } from './editor/conflict-panel'
import { createLeavePrompt } from './editor/leave-prompt'
import { FONT_SIZE, saveShortcutLabel, tabFocusHint } from './editor/options'
import { registerWorkers } from './editor/workers'
import { type Status, statusLabel, statusTone } from './editor/status'
import { createSettingsPanel } from './editor/settings-panel'
import { mountStatusBar } from './editor/status-bar'
import { applyTheme } from './editor/theme'
import './editor/editor.css'

registerWorkers()

// One path for both triggers: a host theme change must not undo a chosen theme.
let themeChoice = resolveThemeChoice(readSettings().theme)
const refreshTheme = (): void => applyTheme(themeChoice, readHostColors())
refreshTheme()
onThemeChange(refreshTheme)

function requireElement<T extends HTMLElement = HTMLElement>(id: string): T {
	const element = document.getElementById(id)
	if (element === null) {
		throw new Error(`Source: #${id} is missing from the page`)
	}
	return element as T
}

const nameElement = requireElement('source-name')
const statusElement = requireElement('source-status')
const announceElement = requireElement('source-announce')
const editorElement = requireElement('source-editor')
const conflictElement = requireElement('source-conflict')
const backButton = requireElement<HTMLButtonElement>('source-back')
const saveButton = requireElement<HTMLButtonElement>('source-save')

let leaving = false

function show(status: Status): void {
	const label = statusLabel(status)
	statusElement.textContent = label
	statusElement.dataset.tone = statusTone(status)
	saveButton.disabled = status.kind !== 'dirty'

	// role="status" is polite and easy to miss; a refused save must interrupt.
	announceElement.textContent = statusTone(status) === 'warning' ? label : ''
}

async function start(): Promise<void> {
	const path = pathFromLocation(window.location.search)
	if (path === null) {
		nameElement.textContent = 'Source'
		statusElement.textContent = 'Open a file from the Files app to edit it here.'
		return
	}

	const fileName = fileNameOf(path)
	nameElement.textContent = fileName
	show({ kind: 'loading' })

	const askBeforeLeaving = createLeavePrompt(requireElement<HTMLDialogElement>('source-ask'))

	const leave = (): void => {
		const folder = parentDirectory(path)
		window.location.href = `${OC.generateUrl('/apps/files/files')}?dir=${encodeURIComponent(folder)}`
	}

	// Revealed before the file is fetched: a failed load must not strand anyone
	// on a page with no way out. See docs/ui.md.
	backButton.textContent = '← Back'
	backButton.title = 'Back to the folder this file is in'
	backButton.hidden = false

	let isDirty = (): boolean => false
	let save: () => Promise<boolean> = async () => true

	backButton.addEventListener('click', () => {
		void (async () => {
			if (!isDirty()) {
				leave()
				return
			}
			const choice = await askBeforeLeaving(fileName)
			if (choice === 'discard') {
				leaving = true
				leave()
			} else if (choice === 'save' && (await save())) {
				leave()
			}
		})()
	})

	const store = createWebdavFileStore(readSession())
	const doc = await EditorDocument.open(store, path)
	const languageId = resolveLanguage(path).languageId
	isDirty = () => doc.isDirty

	const size = assessSize(new Blob([doc.content]).size)
	const editor = monaco.editor.create(editorElement, {
		value: doc.content,
		language: languageId,
		automaticLayout: true,
		fontSize: FONT_SIZE,
		readOnly: size === 'read-only',
		minimap: { enabled: size === 'ok' },
	})
	const statusBarElement = requireElement('source-statusbar')
	mountStatusBar(statusBarElement, editor, monaco.languages.getLanguages())

	const settingsStore = createSettingsStore(readSession(), (url) => OC.generateUrl(url))
	const settingsPanel = createSettingsPanel(requireElement<HTMLDialogElement>('source-settings-dialog'), {
		theme: themeChoice,
		chooseTheme(id: string): void {
			themeChoice = id
			refreshTheme()
		},
		saveTheme: (id: string) => settingsStore.saveSoon('theme', id),
	})
	const settingsButton = requireElement<HTMLButtonElement>('source-settings')
	settingsButton.title = 'Settings'
	settingsButton.setAttribute('aria-label', 'Settings')
	settingsButton.hidden = false
	settingsButton.addEventListener('click', () => settingsPanel.open())
	// VS Code's name, but not its chord: browsers keep Ctrl+T for a new tab.
	editor.addAction({
		id: 'source.colorTheme',
		label: 'Preferences: Color Theme',
		run: () => settingsPanel.open(),
	})

	// addAction rather than addCommand: only an action carries a label, and only
	// a label appears in the command palette and the context menu, with its key
	// beside it. See docs/ui.md.
	requireElement('source-tab-hint').textContent = tabFocusHint(window.navigator.platform)
	editor.addAction({
		id: 'source.toggleTabFocus',
		label: 'Toggle whether Tab moves focus out of the editor',
		keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyM],
		contextMenuGroupId: 'navigation',
		contextMenuOrder: 2,
		run: () => {
			editor.trigger('source', 'editor.action.toggleTabFocusMode', null)
		},
	})

	saveButton.textContent = 'Save'
	saveButton.title = `Save (${saveShortcutLabel(window.navigator.platform)})`
	saveButton.hidden = false

	show(size === 'read-only'
		? { kind: 'failed', message: 'file too large to edit safely — opened read-only' }
		: { kind: 'clean' })

	editor.onDidChangeModelContent(() => {
		doc.setContent(editor.getValue())
		show({ kind: doc.isDirty ? 'dirty' : 'clean' })
	})

	let openConflict: Conflict | null = null

	function closeConflict(): void {
		openConflict = null
		panel.hide()
		editorElement.hidden = false
		statusBarElement.hidden = false
		saveButton.hidden = false
		editor.setValue(doc.content)
		show({ kind: doc.isDirty ? 'dirty' : 'clean' })
		editor.focus()
	}

	const panel = createConflictPanel(conflictElement, {
		keepMine(): void {
			if (openConflict === null) {
				return
			}
			const resolved = panel.resolvedContent()
			const base = openConflict.theirVersion
			show({ kind: 'saving' })
			void doc
				.resolveWith(resolved, base)
				.then(closeConflict)
				// The file moved on again while the conflict was open.
				.catch((error: unknown) => void openConflictView(error))
		},
		takeTheirs(): void {
			if (openConflict === null) {
				return
			}
			doc.adoptTheirs(openConflict)
			closeConflict()
		},
	})

	async function openConflictView(error: unknown): Promise<void> {
		if (isLocked(error)) {
			show({ kind: 'locked' })
			return
		}
		if (!isConflict(error)) {
			show({ kind: 'failed', message: String(error) })
			return
		}

		openConflict = await doc.loadConflict()
		requireElement('source-conflict-text').textContent =
			'This file changed on the server. Nothing was overwritten. Left: on the server, right: yours.'
		requireElement('source-take-theirs').textContent = 'Discard mine'
		requireElement('source-keep-mine').textContent = 'Save my version'
		editorElement.hidden = true
		statusBarElement.hidden = true
		// One primary button on screen at a time, per the design guidelines.
		saveButton.hidden = true
		panel.show(openConflict, languageId)
		show({ kind: 'conflict' })
		// The editor just became hidden; without this, focus falls to the body.
		conflictElement.focus()
	}

	save = async (): Promise<boolean> => {
		if (!doc.isDirty || openConflict !== null) {
			return true
		}
		show({ kind: 'saving' })
		try {
			await doc.save()
			show({ kind: 'clean' })
			return true
		} catch (error) {
			await openConflictView(error)
			return false
		}
	}

	saveButton.addEventListener('click', () => void save())

	// Bound twice on purpose: Monaco's action fires inside the editor, the
	// window listener everywhere else. A double call is harmless — see the
	// in-flight guard in EditorDocument.save and its test.
	editor.addAction({
		id: 'source.save',
		label: 'Save',
		keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS],
		contextMenuGroupId: 'navigation',
		contextMenuOrder: 1,
		run: () => void save(),
	})
	window.addEventListener('keydown', (event) => {
		if ((event.ctrlKey || event.metaKey) && event.key === 's') {
			event.preventDefault()
			void save()
		}
	})

	window.addEventListener('beforeunload', (event) => {
		// Leaving through our own dialog has already asked the question.
		if (doc.isDirty && !leaving) {
			event.preventDefault()
		}
	})
}

void start().catch((error: unknown) => {
	show({ kind: 'failed', message: String(error) })
})
