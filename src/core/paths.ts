export function fileNameOf(path: string): string {
	return path.slice(path.lastIndexOf('/') + 1)
}

/** Where "back" leads. The root is '/', never the empty string. */
export function parentDirectory(path: string): string {
	const slash = path.lastIndexOf('/')
	return slash <= 0 ? '/' : path.slice(0, slash)
}
