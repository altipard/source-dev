import * as monaco from 'monaco-editor'
import { registerWorkers } from './editor/workers'
import { resolveLanguage } from './core/language-registry'
import './editor/editor.css'

registerWorkers()

const container = document.getElementById('source-editor')
if (container === null) {
	throw new Error('Source: #source-editor is missing from the page')
}

monaco.editor.create(container, {
	value: '',
	language: resolveLanguage('untitled.txt').languageId,
	automaticLayout: true,
	readOnly: true,
})
