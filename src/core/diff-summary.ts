/** The shape Monaco reports; an end of 0 means the side has no lines here. */
export interface LineChange {
	originalStartLineNumber: number
	originalEndLineNumber: number
	modifiedStartLineNumber: number
	modifiedEndLineNumber: number
}

function lineCount(start: number, end: number): number {
	return end === 0 ? 0 : end - start + 1
}

function lines(count: number): string {
	return count === 0 ? 'none' : `${count} ${count === 1 ? 'line' : 'lines'}`
}

/**
 * The diff itself is colour on screen. This sentence is what a screen reader
 * has to go on before an irreversible choice. See docs/ui.md.
 */
export function summariseChanges(changes: LineChange[]): string {
	if (changes.length === 0) {
		return 'The two versions are identical.'
	}

	let added = 0
	let removed = 0
	for (const change of changes) {
		added += lineCount(change.modifiedStartLineNumber, change.modifiedEndLineNumber)
		removed += lineCount(change.originalStartLineNumber, change.originalEndLineNumber)
	}

	return `${lines(added)} added, ${lines(removed)} removed.`
}
