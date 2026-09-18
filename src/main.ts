/**
 * Milestone 1 spike: do Monaco's workers start under Nextcloud's CSP?
 *
 * Instruments worker construction instead of checking editor output — Monaco
 * falls back to the main thread silently. See docs/milestone-1-spike.md.
 */
import * as monaco from 'monaco-editor'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
import JsonWorker from 'monaco-editor/languages/features/json/json.worker.js?worker'

interface WorkerAttempt {
	url: string
	type: string
	created: boolean
	failed?: string
}

const attempts: WorkerAttempt[] = []
const cspViolations: string[] = []
const fallbackWarnings: string[] = []

const NativeWorker = window.Worker
class InstrumentedWorker extends NativeWorker {
	constructor(scriptUrl: string | URL, options?: WorkerOptions) {
		const attempt: WorkerAttempt = {
			url: String(scriptUrl).replace(location.origin, ''),
			type: options?.type ?? 'classic',
			created: false,
		}
		attempts.push(attempt)
		try {
			super(scriptUrl, options)
			attempt.created = true
			this.addEventListener('error', (event) => {
				attempt.created = false
				attempt.failed = (event as ErrorEvent).message || 'error event without message'
			})
		} catch (error) {
			attempt.failed = String(error)
			throw error
		}
	}
}
window.Worker = InstrumentedWorker as unknown as typeof Worker

const nativeWarn = console.warn.bind(console)
console.warn = (...args: unknown[]) => {
	const text = args.map(String).join(' ')
	if (/web worker/i.test(text)) {
		fallbackWarnings.push(text.slice(0, 160))
	}
	nativeWarn(...args)
}

document.addEventListener('securitypolicyviolation', (event) => {
	cspViolations.push(`${event.violatedDirective} blocked ${event.blockedURI || '(inline)'}`)
})

// Real files served from the app directory, same-origin. No blob: involved.
;(self as unknown as { MonacoEnvironment: unknown }).MonacoEnvironment = {
	getWorker(_workerId: string, label: string): Worker {
		return label === 'json' ? new JsonWorker() : new EditorWorker()
	},
}

const statusElement = document.getElementById('source-status') as HTMLElement
const editorElement = document.getElementById('source-editor') as HTMLElement

function renderVerdict(): void {
	const created = attempts.filter((a) => a.created)
	const failed = attempts.filter((a) => !a.created)
	const passed =
		created.length > 0 &&
		failed.length === 0 &&
		fallbackWarnings.length === 0 &&
		cspViolations.length === 0

	const lines = [
		`${attempts.length} worker attempts, ${created.length} created, ${failed.length} failed`,
		...attempts.map(
			(a) => `${a.created ? 'OK  ' : 'FAIL'} ${a.url} (type=${a.type})${a.failed ? ' — ' + a.failed : ''}`,
		),
		...fallbackWarnings.map((w) => `MAIN-THREAD FALLBACK: ${w}`),
		...(cspViolations.length ? cspViolations.map((v) => `CSP: ${v}`) : ['CSP: no violations']),
	]

	statusElement.className = passed ? 'pass' : 'fail'
	statusElement.innerHTML =
		`<span class="verdict">${passed ? 'PASS' : 'FAIL'}</span> — ` +
		(passed
			? "all workers run as real threads; worker-src 'self' suffices, blob: not needed"
			: 'at least one worker is not running') +
		`<ul>${lines.map((line) => `<li>${line}</li>`).join('')}</ul>`

	console.log('[source-spike]', passed ? 'PASS' : 'FAIL', { attempts, fallbackWarnings, cspViolations })
}

const INVALID_JSON = `{
  "spike": "Milestone 1 — do the workers start under Nextcloud's CSP?",
  "deliberately_broken":
}`

const editor = monaco.editor.create(editorElement, {
	value: INVALID_JSON,
	language: 'json',
	theme: 'vs-dark',
	automaticLayout: true,
	minimap: { enabled: true },
	fontSize: 13,
})

// Force the language service so the JSON worker is actually needed.
void monaco.languages.json?.getWorker?.()?.catch?.(() => undefined)

statusElement.textContent = 'Measuring worker creation (5s)…'
window.setTimeout(renderVerdict, 5000)

;(window as unknown as { sourceSpike: unknown }).sourceSpike = {
	monaco,
	editor,
	attempts,
	cspViolations,
	fallbackWarnings,
	renderVerdict,
}
