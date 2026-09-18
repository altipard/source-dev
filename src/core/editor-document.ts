import type { FileStore } from './file-store'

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

	async save(): Promise<void> {
		if (this.inFlight !== null) {
			return this.inFlight
		}
		if (!this.isDirty) {
			return
		}

		const content = this.current
		this.inFlight = this.store
			.write(this.path, content, this.currentVersion)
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
}
