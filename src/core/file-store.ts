export interface FileSnapshot {
	content: string
	version: string
}

/** The port to whatever holds the files. Implemented per host, see src/host/. */
export interface FileStore {
	read(path: string): Promise<FileSnapshot>
	/** Writes only if the stored version still matches, and returns the new one. */
	write(path: string, content: string, baseVersion: string): Promise<string>
}

/** The file changed under us; overwriting it would lose someone's work. */
export class ConflictError extends Error {
	constructor(public readonly path: string) {
		super(`Source: ${path} changed since it was opened`)
		this.name = 'ConflictError'
	}
}

// instanceof survives bundling here, but not a second copy of the module;
// the name check keeps the answer stable either way.
export function isConflict(error: unknown): error is ConflictError {
	return error instanceof ConflictError || (error instanceof Error && error.name === 'ConflictError')
}
