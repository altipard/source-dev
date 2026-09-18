import { isConflict, type FileStore } from './file-store'

/** The two versions that met, and the one a write has to be based on. */
export interface Conflict {
	mine: string
	theirs: string
	theirVersion: string
}

/**
 * One open file: its content, the version it was opened at, and whether it
 * still matches what was last written.
 */
export class EditorDocument {
	private current: string
	private saved: string
	private inFlight: Promise<void> | null = null

	private constructor(
		private readonly store: FileStore,
		readonly path: string,
		content: string,
		private currentVersion: string,
	) {
		this.current = content
		this.saved = content
	}

	static async open(store: FileStore, path: string): Promise<EditorDocument> {
		const snapshot = await store.read(path)
		return new EditorDocument(store, path, snapshot.content, snapshot.version)
	}

	get content(): string {
		return this.current
	}

	get version(): string {
		return this.currentVersion
	}

	get isDirty(): boolean {
		return this.current !== this.saved
	}

	setContent(content: string): void {
		this.current = content
	}

	/** Fetches what is on the server without disturbing the unsaved work. */
	async loadConflict(): Promise<Conflict> {
		const snapshot = await this.store.read(this.path)
		return { mine: this.current, theirs: snapshot.content, theirVersion: snapshot.version }
	}

	/** Writes against the version that caused the conflict, ending it. */
	async resolveWith(content: string, baseVersion: string): Promise<void> {
		const version = await this.store.write(this.path, content, baseVersion)
		this.current = content
		this.saved = content
		this.currentVersion = version
	}

	adoptTheirs(conflict: Conflict): void {
		this.current = conflict.theirs
		this.saved = conflict.theirs
		this.currentVersion = conflict.theirVersion
	}

	async save(): Promise<void> {
		if (this.inFlight !== null) {
			return this.inFlight
		}
		if (!this.isDirty) {
			return
		}

		const content = this.current
		this.inFlight = this.writeOnce(content)
			.then((version) => {
				this.currentVersion = version
				// Not `this.current`: the user may have typed on while we waited.
				this.saved = content
			})
			.finally(() => {
				this.inFlight = null
			})

		return this.inFlight
	}

	/**
	 * A lock, a tag or a comment moves the stored version without touching the
	 * file. That is not a conflict, and reporting it as one would teach the user
	 * to ignore the warning. See docs/saving.md.
	 */
	private async writeOnce(content: string): Promise<string> {
		try {
			return await this.store.write(this.path, content, this.currentVersion)
		} catch (error) {
			if (!isConflict(error)) {
				throw error
			}

			const latest = await this.store.read(this.path)
			if (latest.content !== this.saved) {
				throw error
			}

			// Exactly one retry: a second refusal is someone genuinely racing us.
			return this.store.write(this.path, content, latest.version)
		}
	}
}
