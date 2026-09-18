import * as monaco from './monaco'
import { summariseChanges } from '../core/diff-summary'
import type { Conflict } from '../core/editor-document'
import { diffNavigationHint, FONT_SIZE } from './options'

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
	const summary = root.querySelector<HTMLElement>('#source-diff-count')
	const hint = root.querySelector<HTMLElement>('#source-diff-hint')
	const keepButton = root.querySelector<HTMLButtonElement>('#source-keep-mine')
	const discardButton = root.querySelector<HTMLButtonElement>('#source-take-theirs')
	if (diffContainer === null || summary === null || hint === null || keepButton === null || discardButton === null) {
		throw new Error('Source: the conflict panel is missing from the page')
	}

	keepButton.addEventListener('click', () => actions.keepMine())
	discardButton.addEventListener('click', () => actions.takeTheirs())

	let diffEditor: monaco.editor.IStandaloneDiffEditor | null = null

	/** Created once. Commands and listeners registered here would otherwise
	 *  pile up every time a conflict reopens. */
	const editor = (): monaco.editor.IStandaloneDiffEditor => {
		if (diffEditor !== null) {
			return diffEditor
		}

		const created = monaco.editor.createDiffEditor(diffContainer, {
			automaticLayout: true,
			renderSideBySide: true,
			originalEditable: false,
			fontSize: FONT_SIZE,
		})

		// In the palette and the context menu, with the key beside the label.
		for (const [suffix, label, key, step] of [
			['next', 'Read the next difference', monaco.KeyCode.F7, () => created.accessibleDiffViewerNext()],
			['prev', 'Read the previous difference', monaco.KeyMod.Shift | monaco.KeyCode.F7, () => created.accessibleDiffViewerPrev()],
		] as Array<[string, string, number, () => void]>) {
			created.addAction({
				id: `source.diff.${suffix}`,
				label,
				keybindings: [key],
				contextMenuGroupId: 'navigation',
				run: step,
			})
		}

		// The action above only fires while the diff editor has focus, and on
		// opening the focus is on the section so the conflict gets announced.
		// This covers that gap without firing twice. See docs/ui.md.
		root.addEventListener('keydown', (event) => {
			if (event.key !== 'F7' || root.hidden || diffContainer.contains(document.activeElement)) {
				return
			}
			event.preventDefault()
			if (event.shiftKey) {
				created.accessibleDiffViewerPrev()
			} else {
				created.accessibleDiffViewerNext()
			}
		})

		created.onDidUpdateDiff(() => {
			summary.textContent = summariseChanges(created.getLineChanges() ?? [])
		})

		diffEditor = created
		return created
	}

	return {
		show(conflict: Conflict, languageId: string): void {
			root.hidden = false
			const view = editor()
			hint.textContent = diffNavigationHint()

			// Reopening after a second conflict would otherwise leak the old pair.
			const previous = view.getModel()
			previous?.original.dispose()
			previous?.modified.dispose()

			summary.textContent = 'Comparing…'
			view.setModel({
				original: monaco.editor.createModel(conflict.theirs, languageId),
				modified: monaco.editor.createModel(conflict.mine, languageId),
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
