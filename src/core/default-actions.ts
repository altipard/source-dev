/**
 * Which files Source takes over, and which it only offers.
 * The list is measured, not assumed — see docs/file-actions.md.
 */
import { PLAINTEXT, resolveLanguage } from './language-registry'

/** Nothing in Nextcloud opens these: it reports them as octet-stream. */
const UNCONTESTED = [
	'ini', 'cfg', 'conf', 'toml', 'properties', 'log',
	'tf', 'tfvars', 'hcl', 'plist', 'jsonc', 'json5',
	'sql', 'pgsql', 'ts', 'tsx', 'mts', 'cts', 'go', 'rs', 'rb',
	'kt', 'kts', 'swift', 'c', 'h', 'cc', 'cpp', 'cxx', 'hpp', 'cs', 'java',
	'lua', 'dart', 'ex', 'exs', 'clj', 'cljs', 'jl', 'vb', 'tcl',
	'proto', 'graphql', 'gql', 'sol', 'wgsl',
	'bash', 'zsh', 'ksh', 'ps1', 'psm1', 'bat', 'cmd',
	'scss', 'less', 'jsx', 'mjs', 'cjs',
]

/** Text opens these, but as prose. Taking them over is the point of the app. */
const TAKEN_OVER = ['yml', 'yaml', 'json', 'xml', 'sh', 'py', 'php', 'pl', 'pm', 'css', 'js']

const CLAIMED_EXTENSIONS = new Set([...UNCONTESTED, ...TAKEN_OVER])

const CLAIMED_FILENAMES = new Set([
	'dockerfile', 'containerfile', 'makefile', 'vagrantfile', 'jenkinsfile',
	'docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml',
	'.env', '.editorconfig', '.npmrc', '.gitconfig', '.gitignore', '.dockerignore',
	'.bashrc', '.bash_profile', '.zshrc', '.zprofile', '.profile',
])

function nameOf(path: string): string {
	return path.slice(path.lastIndexOf('/') + 1).toLowerCase()
}

function extensionOf(name: string): string | null {
	const dot = name.lastIndexOf('.')
	return dot > 0 ? name.slice(dot + 1) : null
}

/**
 * Registering a default action takes the click away from another app, so this
 * list is deliberately narrower than what the editor can open.
 */
export function claimsByDefault(path: string): boolean {
	const name = nameOf(path)
	if (CLAIMED_FILENAMES.has(name)) {
		return true
	}

	const extension = extensionOf(name)
	return extension !== null && CLAIMED_EXTENSIONS.has(extension)
}

/** The context menu entry: wider, because offering costs nobody anything. */
export function offersOpen(path: string, mimeType: string): boolean {
	if (claimsByDefault(path)) {
		return true
	}
	if (mimeType.startsWith('text/')) {
		return true
	}

	// An extension the editor knows is a stronger signal than the MIME type,
	// which Nextcloud gets wrong for code often enough to be useless alone.
	return resolveLanguage(path).languageId !== PLAINTEXT
}
