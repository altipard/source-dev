import { ConflictError, LockedError, type FileSnapshot, type FileStore } from '../../core/file-store'
import { normalizeVersion } from '../../core/file-version'

export interface NextcloudSession {
	userId: string
	requestToken: string
}

/**
 * Reads and writes through Nextcloud's WebDAV endpoint. Saving is guarded by
 * If-Match, which is what turns a lost update into a refusal.
 * See docs/saving.md.
 */
export function createWebdavFileStore(
	session: NextcloudSession,
	doFetch: typeof fetch = globalThis.fetch,
): FileStore {
	const root = `/remote.php/dav/files/${encodeURIComponent(session.userId)}`

	const urlFor = (path: string): string =>
		root + path.split('/').map(encodeURIComponent).join('/')

	// Required on writes; Nextcloud answers 401 without it.
	const headers = (extra: Record<string, string> = {}): Record<string, string> => ({
		requesttoken: session.requestToken,
		...extra,
	})

	async function currentVersion(path: string): Promise<string> {
		const response = await doFetch(urlFor(path), {
			method: 'HEAD',
			credentials: 'same-origin',
			cache: 'no-store',
			headers: headers(),
		})
		return normalizeVersion(response.headers.get('etag'))
	}

	return {
		async read(path: string): Promise<FileSnapshot> {
			// Measured: a default fetch served a stale, empty body with a stale
			// ETag. Saving against that overwrites the real file with old content,
			// which is the one thing this app promises not to do.
			// See docs/saving.md.
			const response = await doFetch(urlFor(path), {
				method: 'GET',
				credentials: 'same-origin',
				cache: 'no-store',
				headers: headers(),
			})
			if (!response.ok) {
				throw new Error(`Source: could not read ${path} (HTTP ${response.status})`)
			}

			return {
				content: await response.text(),
				version: normalizeVersion(response.headers.get('etag')),
			}
		},

		async write(path: string, content: string, baseVersion: string): Promise<string> {
			const response = await doFetch(urlFor(path), {
				method: 'PUT',
				credentials: 'same-origin',
				headers: headers({
					'If-Match': baseVersion,
					'Content-Type': 'text/plain;charset=utf-8',
				}),
				body: content,
			})

			if (response.status === 412) {
				throw new ConflictError(path)
			}
			if (response.status === 423) {
				throw new LockedError(path)
			}
			if (!response.ok) {
				throw new Error(`Source: could not write ${path} (HTTP ${response.status})`)
			}

			const etag = response.headers.get('etag')
			return etag === null ? currentVersion(path) : normalizeVersion(etag)
		},
	}
}
