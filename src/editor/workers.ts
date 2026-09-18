/**
 * Monaco resolves its workers through this global. Registering it is not
 * optional: without it Monaco silently computes on the main thread.
 * See docs/milestone-1-spike.md, Befund 4.
 *
 * Only JSON keeps a language service; see docs/bundle.md.
 */
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
import JsonWorker from 'monaco-editor/languages/features/json/json.worker.js?worker'

export function registerWorkers(): void {
	;(self as unknown as { MonacoEnvironment: unknown }).MonacoEnvironment = {
		getWorker(_workerId: string, label: string): Worker {
			return label === 'json' ? new JsonWorker() : new EditorWorker()
		},
	}
}
