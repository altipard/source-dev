export type LeaveChoice = 'save' | 'discard' | 'cancel'

const LABELS: Record<LeaveChoice, string> = {
	cancel: 'Cancel',
	discard: 'Leave without saving',
	save: 'Save and leave',
}

/**
 * Uses the native dialog element rather than a div: showModal() brings the
 * focus trap, the inert background, Escape and returning focus to whatever
 * opened it — all of which have to be built and maintained by hand otherwise.
 */
export function createLeavePrompt(dialog: HTMLDialogElement): (fileName: string) => Promise<LeaveChoice> {
	const text = dialog.querySelector<HTMLElement>('#source-ask-text')
	if (text === null) {
		throw new Error('Source: the leave dialog is missing from the page')
	}

	for (const choice of Object.keys(LABELS) as LeaveChoice[]) {
		const button = dialog.querySelector<HTMLButtonElement>(`#source-ask-${choice}`)
		if (button === null) {
			throw new Error(`Source: the leave dialog has no ${choice} button`)
		}
		button.textContent = LABELS[choice]
		button.addEventListener('click', () => dialog.close(choice))
	}

	return (fileName: string) =>
		new Promise<LeaveChoice>((resolve) => {
			text.textContent = `${fileName} has unsaved changes.`
			dialog.addEventListener(
				'close',
				// Escape closes with an empty value, which means the user stays.
				() => resolve((dialog.returnValue as LeaveChoice) || 'cancel'),
				{ once: true },
			)
			dialog.showModal()
		})
}
