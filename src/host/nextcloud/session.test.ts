import { describe, expect, it } from 'vitest'
import { pathFromLocation } from './session'

describe('pathFromLocation', () => {
	it('reads the path the Files app handed over', () => {
		expect(pathFromLocation('?path=/admin/docker-compose.yml')).toBe('/admin/docker-compose.yml')
	})

	it('decodes a path with spaces and umlauts', () => {
		expect(pathFromLocation('?path=%2FMeine%20Ordner%2Fgr%C3%B6%C3%9Fe.conf')).toBe('/Meine Ordner/größe.conf')
	})

	it('reports no path rather than an empty one', () => {
		expect(pathFromLocation('')).toBeNull()
		expect(pathFromLocation('?path=')).toBeNull()
	})
})
