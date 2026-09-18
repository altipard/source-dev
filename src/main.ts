/**
 * Milestone 1 — Machbarkeits-Spike.
 *
 * Frage: Starten Monacos Worker unter der Content Security Policy von
 * Nextcloud, ohne dass blob: erlaubt werden muss?
 *
 * WICHTIG — warum nicht einfach auf Marker geprueft wird:
 * Monaco faellt bei blockierten Workern still auf den Hauptthread zurueck und
 * liefert dieselben Diagnosen. Marker beweisen also gar nichts. Ein erster
 * Versuch dieses Spikes ist genau daran gescheitert und hat "bestanden"
 * gemeldet, obwohl kein einziger Worker lief.
 *
 * Deshalb wird hier direkt gemessen: der Worker-Konstruktor wird umschlossen
 * und jeder Versuch protokolliert, zusaetzlich wird Monacos Fallback-Warnung
 * abgefangen. Bestanden gilt nur, wenn Worker tatsaechlich erzeugt wurden UND
 * kein Fallback gemeldet wurde.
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

// --- Messung 1: jeden Worker-Konstruktoraufruf protokollieren ----------------
const NativeWorker = window.Worker
class InstrumentedWorker extends NativeWorker {
	constructor(scriptUrl: string | URL, options?: WorkerOptions) {
		const record: WorkerAttempt = {
			url: String(scriptUrl).replace(location.origin, ''),
			type: options?.type ?? 'classic',
			created: false,
		}
		attempts.push(record)
		try {
			super(scriptUrl, options)
			record.created = true
			this.addEventListener('error', (event) => {
				record.created = false
				record.failed = (event as ErrorEvent).message || 'error-Event ohne Meldung'
			})
		} catch (error) {
			record.failed = String(error)
			throw error
		}
	}
}
window.Worker = InstrumentedWorker as unknown as typeof Worker

// --- Messung 2: Monacos Fallback-Warnung abfangen ----------------------------
const nativeWarn = console.warn.bind(console)
console.warn = (...args: unknown[]) => {
	const text = args.map(String).join(' ')
	if (/web worker/i.test(text)) {
		fallbackWarnings.push(text.slice(0, 160))
	}
	nativeWarn(...args)
}

// --- Messung 3: CSP-Verstoesse ----------------------------------------------
document.addEventListener('securitypolicyviolation', (event) => {
	cspViolations.push(`${event.violatedDirective} blockierte ${event.blockedURI || '(inline)'}`)
})

// --- Worker fuer die Sprachdienste ------------------------------------------
// Echte Dateien, gleich-origin, aus dem App-Verzeichnis. Kein blob:.
;(self as unknown as { MonacoEnvironment: unknown }).MonacoEnvironment = {
	getWorker(_workerId: string, label: string): Worker {
		return label === 'json' ? new JsonWorker() : new EditorWorker()
	},
}

const statusEl = document.getElementById('source-status') as HTMLElement
const editorEl = document.getElementById('source-editor') as HTMLElement

function renderVerdict(): void {
	const created = attempts.filter((a) => a.created)
	const failed = attempts.filter((a) => !a.created)

	const pass =
		created.length > 0 && failed.length === 0 && fallbackWarnings.length === 0 && cspViolations.length === 0

	const lines: string[] = []
	lines.push(`${attempts.length} Worker-Versuche, ${created.length} erfolgreich, ${failed.length} gescheitert`)
	for (const a of attempts) {
		lines.push(`${a.created ? 'OK  ' : 'FEHL'} ${a.url} (type=${a.type})${a.failed ? ' — ' + a.failed : ''}`)
	}
	for (const w of fallbackWarnings) {
		lines.push(`FALLBACK auf Hauptthread: ${w}`)
	}
	for (const v of cspViolations) {
		lines.push(`CSP: ${v}`)
	}
	if (!cspViolations.length) {
		lines.push('CSP: keine Verstoesse')
	}

	statusEl.className = pass ? 'pass' : 'fail'
	statusEl.innerHTML =
		`<span class="verdict">${pass ? 'BESTANDEN' : 'FEHLGESCHLAGEN'}</span> — ` +
		(pass
			? "Alle Worker laufen als echte Threads. worker-src 'self' genuegt, blob: wird nicht gebraucht."
			: 'Mindestens ein Worker laeuft nicht. Details:') +
		`<ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul>`

	console.log('[source-spike]', pass ? 'BESTANDEN' : 'FEHLGESCHLAGEN', { attempts, fallbackWarnings, cspViolations })
}

const INVALID_JSON = `{
  "spike": "Milestone 1 — starten die Worker unter der Nextcloud-CSP?",
  "hinweis": "Marker allein beweisen nichts, siehe Kommentar in main.ts",
  "absichtlich_kaputt":
}`

const editor = monaco.editor.create(editorEl, {
	value: INVALID_JSON,
	language: 'json',
	theme: 'vs-dark',
	automaticLayout: true,
	minimap: { enabled: true },
	fontSize: 13,
})

// Den Sprachdienst aktiv anstossen, damit der JSON-Worker wirklich gebraucht wird.
void monaco.languages.json?.getWorker?.()?.catch?.(() => undefined)

statusEl.textContent = 'Worker werden erzeugt, Messung laeuft (5 s) …'
window.setTimeout(renderVerdict, 5000)

;(window as unknown as { sourceSpike: unknown }).sourceSpike = {
	monaco,
	editor,
	attempts,
	cspViolations,
	fallbackWarnings,
	renderVerdict,
}
