import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSettingsStore, parseSettings } from './settings'

const encode = (value: unknown): string => Buffer.from(JSON.stringify(value)).toString('base64')

describe('parseSettings', () => {
	it('reads what the page controller handed over as initial state', () => {
		expect(parseSettings(encode({ theme: 'dracula' }))).toEqual({ theme: 'dracula' })
	})

	it('treats a missing or damaged initial state as nothing chosen', () => {
		expect(parseSettings(null)).toEqual({ theme: '' })
		expect(parseSettings('not base64 json')).toEqual({ theme: '' })
		expect(parseSettings(encode({ theme: 42 }))).toEqual({ theme: '' })
	})
})

describe('the settings store', () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	const respond = (status: number) => ({ ok: status >= 200 && status < 300, status }) as Response

	function storeWith(status = 200) {
		const calls: Array<[string, RequestInit]> = []
		const doFetch = vi.fn(async (url: string, init: RequestInit = {}) => {
			calls.push([url, init])
			return respond(status)
		})
		const store = createSettingsStore(
			{ userId: 'admin', requestToken: 'tok-123' },
			(path) => `/index.php${path}`,
			doFetch as unknown as typeof fetch,
		)
		return { store, calls }
	}

	it('stores a value for the current user, with the request token', async () => {
		const { store, calls } = storeWith()
		await store.save('theme', 'nord')

		const [url, init] = calls[0]
		expect(url).toBe('/index.php/apps/source/settings/theme')
		expect(init.method).toBe('PUT')
		expect((init.headers as Record<string, string>).requesttoken).toBe('tok-123')
		expect(JSON.parse(String(init.body))).toEqual({ value: 'nord' })
	})

	it('reports a refused save', async () => {
		const { store } = storeWith(400)
		await expect(store.save('theme', 'nord')).rejects.toThrow(/400/)
	})

	it('sends only the last of several quick changes', async () => {
		vi.useFakeTimers()
		const { store, calls } = storeWith()
		const first = store.saveSoon('theme', 'nord')
		const last = store.saveSoon('theme', 'dracula')
		await vi.runAllTimersAsync()
		await Promise.all([first, last])

		expect(calls).toHaveLength(1)
		expect(JSON.parse(String(calls[0][1].body))).toEqual({ value: 'dracula' })
	})
})
