import type { NextcloudSession } from './webdav-file-store'

export function readSession(): NextcloudSession {
	const user = typeof OC === 'undefined' ? null : OC.getCurrentUser()
	if (user === null) {
		throw new Error('Source: no Nextcloud session on this page')
	}

	return { userId: user.uid, requestToken: OC.requestToken }
}

export function pathFromLocation(search: string): string | null {
	const path = new URLSearchParams(search).get('path')
	return path === null || path === '' ? null : path
}
