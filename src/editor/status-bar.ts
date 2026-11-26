import type * as monaco from './monaco'

export interface CursorPosition {
	lineNumber: number
	column: number
}

/** Mirrors VS Code's wording, so the bar reads the way people already know. */
export function cursorLabel(position: CursorPosition, selectedChars: number[]): string {
	const selected = selectedChars.reduce((sum, chars) => sum + chars, 0)
	if (selectedChars.length > 1) {
		return selected > 0
			? `${selectedChars.length} selections (${selected} characters selected)`
			: `${selectedChars.length} selections`
	}
	const where = `Ln ${position.lineNumber}, Col ${position.column}`
	return selected > 0 ? `${where} (${selected} selected)` : where
}

export function indentationLabel(options: { insertSpaces: boolean; tabSize: number }): string {
	return options.insertSpaces ? `Spaces: ${options.tabSize}` : `Tab Size: ${options.tabSize}`
}

export function eolLabel(eol: string): string {
	return eol === '\r\n' ? 'CRLF' : 'LF'
}

export function languageLabel(languageId: string, aliases: string[] | undefined): string {
	return aliases?.[0] ?? languageId
}

/**
 * Not a live region: the cursor moves on every key press, and announcing each
 * position would drown a screen reader. See docs/ui.md.
 */
export function mountStatusBar(
	element: HTMLElement,
	editor: monaco.editor.IStandaloneCodeEditor,
	languages: monaco.languages.ILanguageExtensionPoint[],
): void {
	const item = (name: string): HTMLElement | null =>
		element.querySelector<HTMLElement>(`[data-item="${name}"]`)
	const cursor = item('cursor')
	const indentation = item('indentation')
	const eol = item('eol')
	const language = item('language')

	const showCursor = (): void => {
		const position = editor.getPosition()
		const model = editor.getModel()
		if (cursor === null || position === null || model === null) {
			return
		}
		const selections = editor.getSelections() ?? []
		cursor.textContent = cursorLabel(
			position,
			selections.map((selection) => model.getValueLengthInRange(selection)),
		)
	}

	const showModel = (): void => {
		const model = editor.getModel()
		if (model === null) {
			return
		}
		if (indentation !== null) {
			indentation.textContent = indentationLabel(model.getOptions())
		}
		if (eol !== null) {
			eol.textContent = eolLabel(model.getEOL())
		}
		if (language !== null) {
			const id = model.getLanguageId()
			language.textContent = languageLabel(id, languages.find((entry) => entry.id === id)?.aliases)
		}
	}

	editor.onDidChangeCursorSelection(showCursor)
	editor.onDidChangeModelOptions(showModel)
	editor.onDidChangeModelLanguage(showModel)
	// Pasting text with other line endings can switch the model's EOL.
	editor.onDidChangeModelContent(showModel)
	showCursor()
	showModel()
	element.hidden = false
}
