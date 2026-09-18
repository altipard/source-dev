import { describe, expect, it } from 'vitest'
import { fileNameOf, parentDirectory } from './paths'

describe('fileNameOf', () => {
	it('takes the name and leaves the directories', () => {
		expect(fileNameOf('/admin/config/deploy.yml')).toBe('deploy.yml')
	})

	it('keeps the case, unlike the matching rules', () => {
		expect(fileNameOf('/srv/Dockerfile')).toBe('Dockerfile')
	})

	it('copes with a bare name', () => {
		expect(fileNameOf('test.py')).toBe('test.py')
	})
})

describe('parentDirectory', () => {
	it('names the folder the file sits in', () => {
		expect(parentDirectory('/admin/config/deploy.yml')).toBe('/admin/config')
	})

	it('reports the root for a file directly in it', () => {
		expect(parentDirectory('/test.py')).toBe('/')
		expect(parentDirectory('test.py')).toBe('/')
	})

	it('does not return an empty string, which is no folder at all', () => {
		expect(parentDirectory('/a.yml')).toBe('/')
	})
})
