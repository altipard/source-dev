import { beforeEach, describe, expect, it, vi } from 'vitest'
import { isConflict, isLocked } from '../../core/file-store'
import { createWebdavFileStore } from './webdav-file-store'

const SESSION = { userId: 'admin', requestToken: 'tok-123' }

interface FakeResponse {
	status: number
	etag?: string
	body?: string
}

function respond({ status, etag, body = '' }: FakeResponse): Response {
	return {
		status,
		ok: status >= 200 && status < 300,
		headers: { get: (name: string) => (name.toLowerCase() === 'etag' ? (etag ?? null) : null) },
		text: async () => body,
	} as unknown as Response
}

function fetchReturning(...responses: FakeResponse[]) {
	const calls: Array<[string, RequestInit]> = []
	const fetchMock = vi.fn(async (url: string, init: RequestInit = {}) => {
		calls.push([url, init])
		return respond(responses[calls.length - 1] ?? responses[responses.length - 1])
	})
	return { fetchMock, calls }
}

function headerOf(init: RequestInit, name: string): string | undefined {
	return (init.headers as Record<string, string> | undefined)?.[name]
}

describe('the Nextcloud WebDAV file store', () => {
	beforeEach(() => {
		vi.restoreAllMocks()
	})

	describe('read', () => {
		it('asks the current user’s DAV root for the file', async () => {
			const { fetchMock, calls } = fetchReturning({ status: 200, etag: '"v1"', body: 'one: 1\n' })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			await store.read('/docker-compose.yml')

			expect(calls[0][0]).toBe('/remote.php/dav/files/admin/docker-compose.yml')
			expect(calls[0][1].credentials).toBe('same-origin')
		})

		it('returns the content and the usable form of the version', async () => {
			const { fetchMock } = fetchReturning({ status: 200, etag: '"abc-gzip"', body: 'one: 1\n' })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			expect(await store.read('/a.yml')).toEqual({ content: 'one: 1\n', version: '"abc"' })
		})

		it('encodes every path segment', async () => {
			const { fetchMock, calls } = fetchReturning({ status: 200, etag: '"v1"' })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			await store.read('/Meine Ordner/größe & maß.conf')

			expect(calls[0][0]).toBe('/remote.php/dav/files/admin/Meine%20Ordner/gr%C3%B6%C3%9Fe%20%26%20ma%C3%9F.conf')
		})

		it('never takes the file from the browser cache', async () => {
			// Measured: a default fetch returned a stale, empty body with a stale
			// ETag. Saving against that overwrites the real file. See docs/saving.md.
			const { fetchMock, calls } = fetchReturning({ status: 200, etag: '"v1"', body: 'x' })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			await store.read('/a.yml')

			expect(calls[0][1].cache).toBe('no-store')
		})

		it('reports a missing file as such', async () => {
			const { fetchMock } = fetchReturning({ status: 404 })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			await expect(store.read('/gone.yml')).rejects.toThrow(/404/)
		})
	})

	describe('write', () => {
		it('sends the token, the expected version and the content', async () => {
			const { fetchMock, calls } = fetchReturning({ status: 204, etag: '"v2"' })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			await store.write('/a.yml', 'two: 2\n', '"v1"')

			const [url, init] = calls[0]
			expect(url).toBe('/remote.php/dav/files/admin/a.yml')
			expect(init.method).toBe('PUT')
			expect(headerOf(init, 'requesttoken')).toBe('tok-123')
			expect(headerOf(init, 'If-Match')).toBe('"v1"')
			expect(init.body).toBe('two: 2\n')
		})

		it('returns the new version from the write itself', async () => {
			const { fetchMock } = fetchReturning({ status: 204, etag: '"v2-gzip"' })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			expect(await store.write('/a.yml', 'x', '"v1"')).toBe('"v2"')
		})

		it('turns a refused precondition into a conflict, not a generic failure', async () => {
			const { fetchMock } = fetchReturning({ status: 412 })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			const error = await store.write('/a.yml', 'x', '"stale"').catch((e: unknown) => e)
			expect(isConflict(error)).toBe(true)
		})

		it('asks for the version separately when the write does not report one', async () => {
			const { fetchMock, calls } = fetchReturning({ status: 204 }, { status: 200, etag: '"v2"' })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			expect(await store.write('/a.yml', 'x', '"v1"')).toBe('"v2"')
			expect(calls[1][1].method).toBe('HEAD')
		})

		it('tells a lock apart from a conflict', async () => {
			const { fetchMock } = fetchReturning({ status: 423 })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			const error = await store.write('/a.yml', 'x', '"v1"').catch((e: unknown) => e)
			expect(isLocked(error)).toBe(true)
			expect(isConflict(error)).toBe(false)
		})

		it('asks for the version without the cache either', async () => {
			const { fetchMock, calls } = fetchReturning({ status: 204 }, { status: 200, etag: '"v2"' })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			await store.write('/a.yml', 'x', '"v1"')

			expect(calls[1][1].cache).toBe('no-store')
		})

		it('does not hide any other refusal', async () => {
			const { fetchMock } = fetchReturning({ status: 507 })
			const store = createWebdavFileStore(SESSION, fetchMock as unknown as typeof fetch)

			const error = await store.write('/a.yml', 'x', '"v1"').catch((e: unknown) => e)
			expect(isConflict(error)).toBe(false)
			expect(error).toMatchObject({ message: expect.stringContaining('507') })
		})
	})
})
