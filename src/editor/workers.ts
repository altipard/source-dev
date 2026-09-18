/**
 * Monaco resolves its workers through this global. Registering it is not
 * optional: without it Monaco silently computes on the main thread.
 * See docs/milestone-1-spike.md, Befund 4.
 */
import CssWorker from 'monaco-editor/languages/features/css/css.worker.js?worker'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
import HtmlWorker from 'monaco-editor/languages/features/html/html.worker.js?worker'
import JsonWorker from 'monaco-editor/languages/features/json/json.worker.js?worker'
import TypeScriptWorker from 'monaco-editor/languages/features/typescript/ts.worker.js?worker'

const BY_LABEL: Record<string, new () => Worker> = {
	json: JsonWorker,
	css: CssWorker,
	scss: CssWorker,
	less: CssWorker,
	html: HtmlWorker,
	handlebars: HtmlWorker,
	razor: HtmlWorker,
	typescript: TypeScriptWorker,
	javascript: TypeScriptWorker,
}

export function registerWorkers(): void {
	;(self as unknown as { MonacoEnvironment: unknown }).MonacoEnvironment = {
		getWorker(_workerId: string, label: string): Worker {
			const WorkerClass = BY_LABEL[label] ?? EditorWorker
			return new WorkerClass()
		},
	}
}
