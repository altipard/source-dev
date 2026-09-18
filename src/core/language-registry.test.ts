import { describe, expect, it } from 'vitest'
import { PLAINTEXT, resolveLanguage } from './language-registry'

describe('resolveLanguage', () => {
	it('maps an extension to its language', () => {
		expect(resolveLanguage('/admin/files/deploy.yml')).toEqual({ languageId: 'yaml', matchedBy: 'extension' })
	})

	it('ignores extension case', () => {
		expect(resolveLanguage('NOTES.YAML').languageId).toBe('yaml')
	})

	it('falls back to plain text for unknown extensions', () => {
		expect(resolveLanguage('backup.9fdc21')).toEqual({ languageId: PLAINTEXT, matchedBy: 'fallback' })
	})

	it('matches extensionless names that carry meaning by filename', () => {
		expect(resolveLanguage('services/web/Dockerfile')).toEqual({ languageId: 'dockerfile', matchedBy: 'filename' })
	})

	it('ignores filename case', () => {
		expect(resolveLanguage('dockerfile').languageId).toBe('dockerfile')
	})

	it('prefers the filename over the extension', () => {
		// 'yml' would win on extension alone; the full name is the more specific signal.
		expect(resolveLanguage('docker-compose.yml').matchedBy).toBe('filename')
	})

	it('treats a leading dot as part of the name, not as an extension', () => {
		expect(resolveLanguage('/admin/files/.env')).toEqual({ languageId: 'ini', matchedBy: 'filename' })
		expect(resolveLanguage('.bashrc').languageId).toBe('shell')
	})

	it('uses the last extension of a multi-part name', () => {
		expect(resolveLanguage('archive.tar.sh').languageId).toBe('shell')
	})

	it('falls back for a name without any extension', () => {
		expect(resolveLanguage('README').languageId).toBe(PLAINTEXT)
	})

	it('reads the name, not the directories above it', () => {
		expect(resolveLanguage('/home/my.python.project/notes').languageId).toBe(PLAINTEXT)
	})

	it('covers the configuration formats the primary user edits', () => {
		const expected: Record<string, string> = {
			'a.yaml': 'yaml',
			'a.toml': 'ini',
			'a.ini': 'ini',
			'a.conf': 'ini',
			'a.json': 'json',
			'a.xml': 'xml',
			'a.sh': 'shell',
			'a.py': 'python',
			'a.sql': 'sql',
			'a.ts': 'typescript',
			'a.md': 'markdown',
		}
		for (const [path, languageId] of Object.entries(expected)) {
			expect(resolveLanguage(path).languageId, path).toBe(languageId)
		}
	})
})
