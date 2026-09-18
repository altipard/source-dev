import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PLAINTEXT, registeredLanguageIds } from '../core/language-registry'

/**
 * monaco.ts is a reduced copy of Monaco's own entry point. Nothing warns when
 * the original gains an entry or when trimming goes one step too far, so these
 * tests compare the two directly.
 */
function read(path: string): string {
	return readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')
}

const MONACO_INDEX = '../../node_modules/monaco-editor/esm/vs/index.js'

function sideEffectImports(source: string, prefix: string): string[] {
	return [...source.matchAll(/^import '([^']+)';?$/gm)]
		.map((match) => match[1])
		.filter((path) => path.startsWith(prefix))
		.map((path) => path.slice(prefix.length))
}

const shipped = sideEffectImports(read(MONACO_INDEX), './')
const ours = sideEffectImports(read('./monaco.ts'), 'monaco-vs/')

describe('the reduced Monaco entry point', () => {
	it('finds both files, rather than comparing two empty lists', () => {
		expect(shipped.length).toBeGreaterThan(100)
		expect(ours.length).toBeGreaterThan(50)
	})

	it('keeps every editor contribution Monaco ships', () => {
		// These are find and replace, folding, multiple cursors and the rest —
		// the reason to use Monaco at all. An upgrade adding one must not drop it.
		const contributions = shipped.filter((path) => !path.startsWith('languages/'))
		expect(ours).toEqual(expect.arrayContaining(contributions))
	})

	it('bundles every language the extension registry can produce', () => {
		// Trimming one away would leave an extension mapping to a grammar that
		// is not there, and Monaco answers that with plain text and no error.
		const missing = registeredLanguageIds()
			.filter((id) => id !== PLAINTEXT && id !== 'json')
			.filter((id) => !ours.includes(`languages/definitions/${id}/register.js`))
		expect(missing).toEqual([])
	})

	it('bundles no language the registry cannot reach', () => {
		const reachable = new Set(registeredLanguageIds())
		const dead = ours
			.filter((path) => path.startsWith('languages/definitions/'))
			.map((path) => path.split('/')[2])
			.filter((id) => !reachable.has(id))
		expect(dead).toEqual([])
	})

	it('keeps JSON as the only language service', () => {
		// The others cost 8.4 MB of workers for files this app is not built for.
		const features = ours.filter((path) => path.startsWith('languages/features/'))
		expect(features).toEqual(['languages/features/json/register.js'])
	})
})
