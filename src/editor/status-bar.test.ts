import { describe, expect, it } from 'vitest'
import { cursorLabel, eolLabel, indentationLabel, languageLabel } from './status-bar'

describe('cursorLabel', () => {
	it('names line and column of a plain cursor', () => {
		expect(cursorLabel({ lineNumber: 12, column: 5 }, [0])).toBe('Ln 12, Col 5')
	})

	it('adds how much a single selection covers', () => {
		expect(cursorLabel({ lineNumber: 3, column: 1 }, [23])).toBe('Ln 3, Col 1 (23 selected)')
	})

	it('counts cursors instead of naming one position when there are several', () => {
		expect(cursorLabel({ lineNumber: 3, column: 1 }, [0, 0, 0])).toBe('3 selections')
	})

	it('sums what several selections cover', () => {
		expect(cursorLabel({ lineNumber: 3, column: 1 }, [4, 0, 6])).toBe(
			'3 selections (10 characters selected)',
		)
	})
})

describe('indentationLabel', () => {
	it('says spaces and their width', () => {
		expect(indentationLabel({ insertSpaces: true, tabSize: 2 })).toBe('Spaces: 2')
	})

	it('says tabs and how wide they are drawn', () => {
		expect(indentationLabel({ insertSpaces: false, tabSize: 4 })).toBe('Tab Size: 4')
	})
})

describe('eolLabel', () => {
	it('tells Unix and Windows line endings apart', () => {
		expect(eolLabel('\n')).toBe('LF')
		expect(eolLabel('\r\n')).toBe('CRLF')
	})
})

describe('languageLabel', () => {
	it('uses the first alias, which is the name people know', () => {
		expect(languageLabel('yaml', ['YAML', 'yaml', 'YML', 'yml'])).toBe('YAML')
	})

	it('falls back to the id rather than showing nothing', () => {
		expect(languageLabel('ini', undefined)).toBe('ini')
		expect(languageLabel('ini', [])).toBe('ini')
	})
})
