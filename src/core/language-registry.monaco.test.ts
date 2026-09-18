import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { PLAINTEXT, registeredLanguageIds } from './language-registry'

/**
 * Monaco answers an unknown language id with plain text and no error, so a typo
 * or a language it never shipped would cost highlighting silently.
 */
function languagesMonacoShips(): Set<string> {
	const base = fileURLToPath(new URL('../../node_modules/monaco-editor/esm/vs/languages/', import.meta.url))
	const directories = (path: string) =>
		readdirSync(path, { withFileTypes: true })
			.filter((entry) => entry.isDirectory())
			.map((entry) => entry.name)

	return new Set([
		PLAINTEXT,
		...directories(base + 'definitions'),
		// Languages whose support arrives as a worker-backed feature instead.
		...directories(base + 'features').filter((name) => name !== 'common'),
	])
}

describe('language registry', () => {
	it('emits only language ids that Monaco ships', () => {
		const shipped = languagesMonacoShips()
		const unknown = registeredLanguageIds().filter((id) => !shipped.has(id))
		expect(unknown).toEqual([])
	})

	it('finds the reference language set, not an empty directory', () => {
		expect(languagesMonacoShips().size).toBeGreaterThan(50)
	})
})
