export type Status =
	| { kind: 'loading' }
	| { kind: 'clean' }
	| { kind: 'dirty' }
	| { kind: 'saving' }
	| { kind: 'conflict' }
	| { kind: 'failed'; message: string }

export function statusLabel(status: Status): string {
	switch (status.kind) {
		case 'loading':
			return 'Loading…'
		case 'clean':
			return 'Saved'
		case 'dirty':
			return 'Unsaved changes'
		case 'saving':
			return 'Saving…'
		case 'conflict':
			return 'Changed on the server — nothing was overwritten'
		case 'failed':
			return `Not saved: ${status.message}`
	}
}

/** Drives the colour of the bar, so a failure is not just another grey line. */
export function statusTone(status: Status): 'neutral' | 'pending' | 'warning' {
	switch (status.kind) {
		case 'conflict':
		case 'failed':
			return 'warning'
		case 'saving':
		case 'loading':
			return 'pending'
		default:
			return 'neutral'
	}
}
