import { describe, expect, it } from 'vitest'
import { claimsByDefault, offersOpen } from './default-actions'

describe('claimsByDefault', () => {
	it('claims what nothing in Nextcloud can open today', () => {
		// Measured: Nextcloud reports application/octet-stream for all of these,
		// so no viewer offers them at all. See docs/file-actions.md.
		for (const name of ['a.ini', 'a.toml', 'a.sql', 'a.ts', 'a.go', 'a.rs', 'a.rb', 'a.properties', 'a.log']) {
			expect(claimsByDefault(name), name).toBe(true)
		}
	})

	it('claims the configuration files that have no extension', () => {
		expect(claimsByDefault('Dockerfile')).toBe(true)
		expect(claimsByDefault('/srv/app/.env')).toBe(true)
		expect(claimsByDefault('Makefile')).toBe(true)
	})

	it('takes the code formats away from Text deliberately', () => {
		for (const name of ['a.yml', 'a.yaml', 'a.json', 'a.xml', 'a.sh', 'a.py', 'a.php', 'a.css', 'a.js', 'a.conf']) {
			expect(claimsByDefault(name), name).toBe(true)
		}
	})

	it('leaves prose and tables to the apps built for them', () => {
		// Markdown is a product decision from the PRD, not an oversight.
		for (const name of ['notes.md', 'notes.txt', 'table.csv', 'page.html', 'logo.svg']) {
			expect(claimsByDefault(name), name).toBe(false)
		}
	})

	it('claims nothing it does not know', () => {
		expect(claimsByDefault('holiday.jpg')).toBe(false)
		expect(claimsByDefault('archive.tar.gz')).toBe(false)
		expect(claimsByDefault('report.docx')).toBe(false)
	})

	it('ignores case, because file systems do not agree on it', () => {
		expect(claimsByDefault('DOCKERFILE')).toBe(true)
		expect(claimsByDefault('Config.YML')).toBe(true)
	})
})

describe('offersOpen', () => {
	it('offers everything it would claim anyway', () => {
		expect(offersOpen('a.yml', 'application/yaml')).toBe(true)
		expect(offersOpen('Dockerfile', 'application/octet-stream')).toBe(true)
	})

	it('offers the formats it deliberately does not claim', () => {
		// Reachable from the context menu is the whole point of not claiming them.
		expect(offersOpen('notes.md', 'text/markdown')).toBe(true)
		expect(offersOpen('notes.txt', 'text/plain')).toBe(true)
		expect(offersOpen('table.csv', 'text/csv')).toBe(true)
	})

	it('offers an unknown extension that the server says is text', () => {
		expect(offersOpen('weird.qqq', 'text/x-nfo')).toBe(true)
	})

	it('stays out of the menu for things that are not text', () => {
		expect(offersOpen('holiday.jpg', 'image/jpeg')).toBe(false)
		expect(offersOpen('report.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBe(false)
		expect(offersOpen('archive.zip', 'application/zip')).toBe(false)
	})

	it('does not offer a binary blob just because Nextcloud cannot name it', () => {
		expect(offersOpen('mystery.bin', 'application/octet-stream')).toBe(false)
	})
})
