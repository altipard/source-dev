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

	// Something on the Nextcloud page calls preventDefault on Escape, which
	// suppresses the browser's own close request. Measured, see docs/ui.md.
	dialog.addEventListener('keydown', (event) => {
		if (event.key === 'Escape' && dialog.open) {
			event.stopPropagation()
			dialog.close('cancel')
		}
	})

	return (fileName: string) =>
		new Promise<LeaveChoice>((resolve) => {
			// The browser returns focus to whatever had it, which is the editor
			// when the dialog was opened by a click. Name the target instead.
			const opener = document.activeElement
			const restore = (): void => {
				const target = opener instanceof HTMLElement && opener.isConnected ? opener : null
				;(target ?? dialog.ownerDocument.getElementById('source-back'))?.focus()
			}

			text.textContent = `${fileName} has unsaved changes.`
			dialog.addEventListener(
				'close',
				() => {
					restore()
					// Escape closes with an empty value, which means the user stays.
					resolve((dialog.returnValue as LeaveChoice) || 'cancel')
				},
				{ once: true },
			)
			dialog.returnValue = ''
			dialog.showModal()
		})
}
