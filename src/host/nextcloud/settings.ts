import type { NextcloudSession } from './webdav-file-store'

export interface Settings {
	theme: string
}

/**
 * The page controller hands the stored values over with the page, so the
 * editor starts in the right theme instead of flashing the default first.
 */
export function parseSettings(encoded: string | null): Settings {
	try {
		const value: unknown = JSON.parse(atob(encoded ?? ''))
		const theme = (value as { theme?: unknown } | null)?.theme
		return { theme: typeof theme === 'string' ? theme : '' }
	} catch {
		return { theme: '' }
	}
}

export function readSettings(): Settings {
	const element = document.getElementById('initial-state-source-settings')
	return parseSettings(element instanceof HTMLInputElement ? element.value : null)
}

export interface SettingsStore {
	save(key: keyof Settings, value: string): Promise<void>
	/** Arrowing through a list fires a change per step; only the last counts. */
	saveSoon(key: keyof Settings, value: string): Promise<void>
}

const SETTLE_MS = 400

export function createSettingsStore(
	session: NextcloudSession,
	generateUrl: (path: string) => string,
	doFetch: typeof fetch = globalThis.fetch,
): SettingsStore {
	async function save(key: keyof Settings, value: string): Promise<void> {
		const response = await doFetch(generateUrl(`/apps/source/settings/${key}`), {
			method: 'PUT',
			credentials: 'same-origin',
			headers: { requesttoken: session.requestToken, 'Content-Type': 'application/json' },
			body: JSON.stringify({ value }),
		})
		if (!response.ok) {
			throw new Error(`saving the setting failed with ${response.status}`)
		}
	}

	let timer: ReturnType<typeof setTimeout> | undefined
	let pending: Array<{ resolve: () => void; reject: (error: unknown) => void }> = []

	function saveSoon(key: keyof Settings, value: string): Promise<void> {
		clearTimeout(timer)
		return new Promise<void>((resolve, reject) => {
			pending.push({ resolve, reject })
			timer = setTimeout(() => {
				const waiting = pending
				pending = []
				save(key, value).then(
					() => waiting.forEach((entry) => entry.resolve()),
					(error: unknown) => waiting.forEach((entry) => entry.reject(error)),
				)
			}, SETTLE_MS)
		})
	}

	return { save, saveSoon }
}
