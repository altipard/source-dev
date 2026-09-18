import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ConflictError, type FileStore } from './file-store'
import { EditorDocument } from './editor-document'

function storeHolding(content: string, version = '"v1"'): FileStore & { writes: Array<[string, string, string]> } {
	const writes: Array<[string, string, string]> = []
	return {
		writes,
		read: vi.fn(async () => ({ content, version })),
		write: vi.fn(async (path: string, text: string, baseVersion: string) => {
			writes.push([path, text, baseVersion])
			return '"v2"'
		}),
	}
}

describe('EditorDocument', () => {
	let store: ReturnType<typeof storeHolding>

	beforeEach(() => {
		store = storeHolding('one: 1\n')
	})

	it('carries the content and the version the store reported', async () => {
		const doc = await EditorDocument.open(store, '/compose.yml')
		expect(doc.content).toBe('one: 1\n')
		expect(doc.version).toBe('"v1"')
	})

	it('is clean right after opening', async () => {
		const doc = await EditorDocument.open(store, '/compose.yml')
		expect(doc.isDirty).toBe(false)
	})

	it('becomes dirty on a change and clean again when the change is undone', async () => {
		const doc = await EditorDocument.open(store, '/compose.yml')
		doc.setContent('one: 2\n')
		expect(doc.isDirty).toBe(true)
		doc.setContent('one: 1\n')
		expect(doc.isDirty).toBe(false)
	})

	it('writes against the version it opened, not against nothing', async () => {
		const doc = await EditorDocument.open(store, '/compose.yml')
		doc.setContent('one: 2\n')
		await doc.save()
		expect(store.writes).toEqual([['/compose.yml', 'one: 2\n', '"v1"']])
	})

	it('adopts the version the write returned, so the next save is not a false conflict', async () => {
		const doc = await EditorDocument.open(store, '/compose.yml')
		doc.setContent('one: 2\n')
		await doc.save()
		expect(doc.version).toBe('"v2"')
		expect(doc.isDirty).toBe(false)

		doc.setContent('one: 3\n')
		await doc.save()
		expect(store.writes[1]).toEqual(['/compose.yml', 'one: 3\n', '"v2"'])
	})

	it('does not touch the server when nothing changed', async () => {
		const doc = await EditorDocument.open(store, '/compose.yml')
		await doc.save()
		expect(store.write).not.toHaveBeenCalled()
	})

	it('keeps the unsaved work when the write is refused as a conflict', async () => {
		const doc = await EditorDocument.open(store, '/compose.yml')
		doc.setContent('mine\n')
		store.write = vi.fn(async () => {
			throw new ConflictError('/compose.yml')
		})

		await expect(doc.save()).rejects.toBeInstanceOf(ConflictError)
		expect(doc.content).toBe('mine\n')
		expect(doc.isDirty).toBe(true)
		expect(doc.version).toBe('"v1"')
	})

	it('stays dirty when the write fails for any other reason', async () => {
		const doc = await EditorDocument.open(store, '/compose.yml')
		doc.setContent('mine\n')
		store.write = vi.fn(async () => {
			throw new Error('network down')
		})

		await expect(doc.save()).rejects.toThrow('network down')
		expect(doc.isDirty).toBe(true)
	})

	it('refuses a second save while the first is still running', async () => {
		const doc = await EditorDocument.open(store, '/compose.yml')
		doc.setContent('one: 2\n')
		let release: () => void = () => {}
		store.write = vi.fn(
			() => new Promise<string>((resolve) => { release = () => resolve('"v2"') }),
		)

		const first = doc.save()
		const second = doc.save()
		release()
		await Promise.all([first, second])

		expect(store.write).toHaveBeenCalledTimes(1)
	})
})
