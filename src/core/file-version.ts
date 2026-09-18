/**
 * A file version is the entity tag the server reports, in the exact shape
 * If-Match expects it back. See docs/saving.md.
 */
export function normalizeVersion(etag: string | null | undefined): string {
	if (etag === null || etag === undefined || etag === '') {
		throw new Error('Source: the server reported no version for this file')
	}

	return etag
		.replace(/^W\//, '') // If-Match compares strongly; a weak tag never matches.
		.replace(/-gzip"$/, '"') // mod_deflate appends this to compressed responses.
}
