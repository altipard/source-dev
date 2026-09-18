import * as monaco from './editor/monaco'
import { type Conflict, EditorDocument } from './core/editor-document'
import { assessSize } from './core/file-size'
import { isConflict } from './core/file-store'
import { resolveLanguage } from './core/language-registry'
import { pathFromLocation, readSession } from './host/nextcloud/session'
import { createWebdavFileStore } from './host/nextcloud/webdav-file-store'
import { readHostColors, onThemeChange } from './host/nextcloud/theme'
import { createConflictPanel } from './editor/conflict-panel'
import { FONT_SIZE } from './editor/options'
import { applyTheme } from './editor/theme'
import { registerWorkers } from './editor/workers'
import { type Status, statusLabel, statusTone } from './editor/status'
import './editor/editor.css'

registerWorkers()
applyTheme(readHostColors())
onThemeChange(() => applyTheme(readHostColors()))

function requireElement(id: string): HTMLElement {
	const element = document.getElementById(id)
	if (element === null) {
		throw new Error(`Source: #${id} is missing from the page`)
	}
	return element
}

const nameElement = requireElement('source-name')
const statusElement = requireElement('source-status')
const editorElement = requireElement('source-editor')
const conflictElement = requireElement('source-conflict')

function show(status: Status): void {
	statusElement.textContent = statusLabel(status)
	statusElement.dataset.tone = statusTone(status)
}

async function start(): Promise<void> {
	const path = pathFromLocation(window.location.search)
	if (path === null) {
		nameElement.textContent = 'Source'
		statusElement.textContent = 'Open a file from the Files app to edit it here.'
		return
	}

	nameElement.textContent = path.slice(path.lastIndexOf('/') + 1)
	show({ kind: 'loading' })

	const store = createWebdavFileStore(readSession())
	const doc = await EditorDocument.open(store, path)
	const languageId = resolveLanguage(path).languageId

	const size = assessSize(new Blob([doc.content]).size)
	const editor = monaco.editor.create(editorElement, {
		value: doc.content,
		language: languageId,
		automaticLayout: true,
		fontSize: FONT_SIZE,
		readOnly: size === 'read-only',
		minimap: { enabled: size === 'ok' },
	})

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
		editor.setValue(doc.content)
		show({ kind: doc.isDirty ? 'dirty' : 'clean' })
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
		panel.show(openConflict, languageId)
		show({ kind: 'conflict' })
	}

	async function save(): Promise<void> {
		if (!doc.isDirty || openConflict !== null) {
			return
		}
		show({ kind: 'saving' })
		try {
			await doc.save()
			show({ kind: 'clean' })
		} catch (error) {
			await openConflictView(error)
		}
	}

	editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => void save())
	window.addEventListener('keydown', (event) => {
		if ((event.ctrlKey || event.metaKey) && event.key === 's') {
			event.preventDefault()
			void save()
		}
	})

	window.addEventListener('beforeunload', (event) => {
		if (doc.isDirty) {
			event.preventDefault()
		}
	})
}

void start().catch((error: unknown) => {
	show({ kind: 'failed', message: String(error) })
})
