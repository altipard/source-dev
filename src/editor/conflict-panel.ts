import * as monaco from './monaco'
import { summariseChanges } from '../core/diff-summary'
import type { Conflict } from '../core/editor-document'
import { FONT_SIZE } from './options'

export interface ConflictPanel {
	show(conflict: Conflict, languageId: string): void
	hide(): void
	/** What the user has in the right-hand pane, edits included. */
	resolvedContent(): string
}

export interface ConflictActions {
	keepMine(): void
	takeTheirs(): void
}

export function createConflictPanel(root: HTMLElement, actions: ConflictActions): ConflictPanel {
	const diffContainer = root.querySelector<HTMLElement>('#source-diff')
	const summary = root.querySelector<HTMLElement>('#source-diff-summary')
	const keepButton = root.querySelector<HTMLButtonElement>('#source-keep-mine')
	const discardButton = root.querySelector<HTMLButtonElement>('#source-take-theirs')
	if (diffContainer === null || summary === null || keepButton === null || discardButton === null) {
		throw new Error('Source: the conflict panel is missing from the page')
	}

	keepButton.addEventListener('click', () => actions.keepMine())
	discardButton.addEventListener('click', () => actions.takeTheirs())

	let diffEditor: monaco.editor.IStandaloneDiffEditor | null = null

	return {
		show(conflict: Conflict, languageId: string): void {
			root.hidden = false
			diffEditor ??= monaco.editor.createDiffEditor(diffContainer, {
				automaticLayout: true,
				renderSideBySide: true,
				originalEditable: false,
				fontSize: FONT_SIZE,
			})

			// Reopening after a second conflict would otherwise leak the old pair.
			const previous = diffEditor.getModel()
			previous?.original.dispose()
			previous?.modified.dispose()

			diffEditor.setModel({
				original: monaco.editor.createModel(conflict.theirs, languageId),
				modified: monaco.editor.createModel(conflict.mine, languageId),
			})

			summary.textContent = 'Comparing…'
			diffEditor.onDidUpdateDiff(() => {
				summary.textContent = summariseChanges(diffEditor?.getLineChanges() ?? [])
			})
		},

		hide(): void {
			root.hidden = true
		},

		resolvedContent(): string {
			return diffEditor?.getModifiedEditor().getValue() ?? ''
		},
	}
}
