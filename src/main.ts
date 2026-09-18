import * as monaco from 'monaco-editor'
import { EditorDocument } from './core/editor-document'
import { assessSize } from './core/file-size'
import { isConflict } from './core/file-store'
import { resolveLanguage } from './core/language-registry'
import { pathFromLocation, readSession } from './host/nextcloud/session'
import { createWebdavFileStore } from './host/nextcloud/webdav-file-store'
import { registerWorkers } from './editor/workers'
import { type Status, statusLabel, statusTone } from './editor/status'
import './editor/editor.css'

registerWorkers()

const nameElement = requireElement('source-name')
const statusElement = requireElement('source-status')
const editorElement = requireElement('source-editor')

function requireElement(id: string): HTMLElement {
	const element = document.getElementById(id)
	if (element === null) {
		throw new Error(`Source: #${id} is missing from the page`)
	}
	return element
}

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

	const size = assessSize(new Blob([doc.content]).size)
	const editor = monaco.editor.create(editorElement, {
		value: doc.content,
		language: resolveLanguage(path).languageId,
		automaticLayout: true,
		readOnly: size === 'read-only',
		minimap: { enabled: size === 'ok' },
	})

	if (size === 'read-only') {
		show({ kind: 'failed', message: 'file too large to edit safely — opened read-only' })
	} else {
		show({ kind: 'clean' })
	}

	editor.onDidChangeModelContent(() => {
		doc.setContent(editor.getValue())
		show({ kind: doc.isDirty ? 'dirty' : 'clean' })
	})

	async function save(): Promise<void> {
		if (!doc.isDirty) {
			return
		}
		show({ kind: 'saving' })
		try {
			await doc.save()
			show({ kind: 'clean' })
		} catch (error) {
			// Slice 2 turns this into a diff; until then the work is simply kept.
			show(isConflict(error) ? { kind: 'conflict' } : { kind: 'failed', message: String(error) })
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
