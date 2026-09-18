export type LeaveChoice = 'save' | 'discard' | 'cancel'

/**
 * A dialog of our own. window.confirm would block every later interaction with
 * the page, and the page is the editor.
 */
export function createLeavePrompt(root: HTMLElement): (fileName: string) => Promise<LeaveChoice> {
	const text = root.querySelector<HTMLElement>('#source-ask-text')
	const buttons: Array<[string, LeaveChoice]> = [
		['#source-ask-cancel', 'cancel'],
		['#source-ask-discard', 'discard'],
		['#source-ask-save', 'save'],
	]

	const labels: Record<LeaveChoice, string> = {
		cancel: 'Cancel',
		discard: 'Leave without saving',
		save: 'Save and leave',
	}

	let decide: ((choice: LeaveChoice) => void) | null = null

	function close(choice: LeaveChoice): void {
		root.hidden = true
		decide?.(choice)
		decide = null
	}

	for (const [selector, choice] of buttons) {
		const button = root.querySelector<HTMLButtonElement>(selector)
		if (button === null || text === null) {
			throw new Error('Source: the leave dialog is missing from the page')
		}
		button.textContent = labels[choice]
		button.addEventListener('click', () => close(choice))
	}

	root.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') {
			close('cancel')
		}
	})

	return (fileName: string) =>
		new Promise<LeaveChoice>((resolve) => {
			text!.textContent = `${fileName} has unsaved changes.`
			root.hidden = false
			root.querySelector<HTMLButtonElement>('#source-ask-save')?.focus()
			decide = resolve
		})
}
