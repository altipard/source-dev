/**
 * Extension-to-language mapping, deliberately independent of MIME detection.
 * See docs/language-registry.md.
 */

export const PLAINTEXT = 'plaintext'

export type LanguageMatch = 'filename' | 'extension' | 'fallback'

export interface LanguageResolution {
	languageId: string
	matchedBy: LanguageMatch
}

/** Checked before extensions, so a full name can override its own suffix. */
const BY_FILENAME: Record<string, string> = {
	'dockerfile': 'dockerfile',
	'containerfile': 'dockerfile',
	'docker-compose.yml': 'yaml',
	'docker-compose.yaml': 'yaml',
	'compose.yml': 'yaml',
	'compose.yaml': 'yaml',
	'.env': 'ini',
	'.editorconfig': 'ini',
	'.npmrc': 'ini',
	'.gitconfig': 'ini',
	'.bashrc': 'shell',
	'.bash_profile': 'shell',
	'.zshrc': 'shell',
	'.zprofile': 'shell',
	'.profile': 'shell',
}

const BY_EXTENSION: Record<string, string> = {
	// Configuration — the formats the primary user reaches for.
	yml: 'yaml',
	yaml: 'yaml',
	toml: 'ini', // Monaco ships no TOML grammar; ini is the closest it has.
	ini: 'ini',
	cfg: 'ini',
	conf: 'ini',
	properties: 'ini',
	json: 'json',
	jsonc: 'json',
	json5: 'json',
	xml: 'xml',
	plist: 'xml',
	svg: 'xml',
	hcl: 'hcl',
	tf: 'hcl',
	tfvars: 'hcl',

	// Shells and batch
	sh: 'shell',
	bash: 'shell',
	zsh: 'shell',
	ksh: 'shell',
	ps1: 'powershell',
	psm1: 'powershell',
	bat: 'bat',
	cmd: 'bat',

	// Programming languages
	py: 'python',
	rb: 'ruby',
	pl: 'perl',
	pm: 'perl',
	php: 'php',
	go: 'go',
	rs: 'rust',
	java: 'java',
	kt: 'kotlin',
	kts: 'kotlin',
	swift: 'swift',
	c: 'cpp',
	h: 'cpp',
	cc: 'cpp',
	cpp: 'cpp',
	cxx: 'cpp',
	hpp: 'cpp',
	cs: 'csharp',
	fs: 'fsharp',
	fsx: 'fsharp',
	scala: 'scala',
	lua: 'lua',
	r: 'r',
	dart: 'dart',
	ex: 'elixir',
	exs: 'elixir',
	clj: 'clojure',
	cljs: 'clojure',
	jl: 'julia',
	vb: 'vb',
	tcl: 'tcl',
	sol: 'solidity',
	wgsl: 'wgsl',
	proto: 'protobuf',
	graphql: 'graphql',
	gql: 'graphql',

	// Web
	js: 'javascript',
	mjs: 'javascript',
	cjs: 'javascript',
	jsx: 'javascript',
	ts: 'typescript',
	mts: 'typescript',
	cts: 'typescript',
	tsx: 'typescript',
	css: 'css',
	scss: 'scss',
	less: 'less',
	html: 'html',
	htm: 'html',
	pug: 'pug',
	twig: 'twig',
	liquid: 'liquid',
	hbs: 'handlebars',

	// Markup
	md: 'markdown',
	markdown: 'markdown',
	mdx: 'mdx',
	rst: 'restructuredtext',

	// Queries
	sql: 'sql',
	pgsql: 'pgsql',
}

export function resolveLanguage(path: string): LanguageResolution {
	const name = path.slice(path.lastIndexOf('/') + 1).toLowerCase()

	const byFilename = BY_FILENAME[name]
	if (byFilename !== undefined) {
		return { languageId: byFilename, matchedBy: 'filename' }
	}

	// Position 0 means a dotfile, whose name is not a suffix of anything.
	const dot = name.lastIndexOf('.')
	if (dot > 0) {
		const byExtension = BY_EXTENSION[name.slice(dot + 1)]
		if (byExtension !== undefined) {
			return { languageId: byExtension, matchedBy: 'extension' }
		}
	}

	return { languageId: PLAINTEXT, matchedBy: 'fallback' }
}

export function registeredLanguageIds(): string[] {
	return [...new Set([...Object.values(BY_FILENAME), ...Object.values(BY_EXTENSION)])]
}
