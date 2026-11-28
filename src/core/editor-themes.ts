/** Following Nextcloud's own colours stays the default. See docs/theme.md. */
export const DEFAULT_THEME = 'nextcloud'

export type TokenRole =
	| 'comment'
	| 'keyword'
	| 'string'
	| 'escape'
	| 'number'
	| 'constant'
	| 'type'
	| 'variable'
	| 'function'
	| 'tag'
	| 'attribute'
	| 'property'
	| 'regexp'
	| 'operator'

export type TokenStyle = string | { color: string; fontStyle: string }

export interface EditorTheme {
	id: string
	label: string
	/** The upstream file at a fixed commit; the colours are copied from it. */
	source: string
	background: string
	foreground: string
	selection?: string
	lineHighlight?: string
	cursor?: string
	lineNumber?: string
	lineNumberActive?: string
	widget?: string
	tokens: Partial<Record<TokenRole, TokenStyle>>
}

/**
 * Reduced from the VS Code themes named in `source`, all MIT licensed; the
 * notices are in THIRD-PARTY-NOTICES.md. How the reduction works and why
 * Solarized Light is missing: docs/theme.md.
 */
export const EDITOR_THEMES: readonly EditorTheme[] = [
	{
		id: 'one-dark-pro',
		label: 'One Dark Pro',
		source: 'https://github.com/Binaryify/OneDark-Pro/blob/c2f18e25bd971c25dbbdb15df153d5fefd62b5cf/themes/OneDark-Pro.json',
		background: '#282c34',
		foreground: '#abb2bf',
		selection: '#67769660',
		lineHighlight: '#2c313c',
		cursor: '#528bff',
		lineNumber: '#495162',
		lineNumberActive: '#abb2bf',
		widget: '#21252b',
		tokens: {
			comment: { color: '#7f848e', fontStyle: 'italic' },
			keyword: '#c678dd',
			string: '#98c379',
			escape: '#56b6c2',
			number: '#d19a66',
			constant: '#d19a66',
			type: '#e5c07b',
			variable: '#e06c75',
			function: '#61afef',
			tag: '#e06c75',
			attribute: '#d19a66',
			property: '#e06c75',
			regexp: '#e06c75',
			operator: '#abb2bf',
		},
	},
	{
		id: 'dracula',
		label: 'Dracula',
		source: 'https://github.com/dracula/visual-studio-code/blob/b50e62e320906d5f57a8bf05fd6ddf23b890d6dd/src/dracula.yml',
		background: '#282a36',
		foreground: '#f8f8f2',
		selection: '#44475a',
		lineNumber: '#6272a4',
		widget: '#21222c',
		tokens: {
			comment: '#6272a4',
			keyword: '#ff79c6',
			string: '#f1fa8c',
			escape: '#ff79c6',
			number: '#bd93f9',
			constant: '#bd93f9',
			type: '#8be9fd',
			variable: '#f8f8f2',
			function: '#50fa7b',
			tag: '#ff79c6',
			attribute: { color: '#50fa7b', fontStyle: 'italic' },
			property: { color: '#8be9fd', fontStyle: 'italic' },
			regexp: '#f1fa8c',
			operator: '#ff79c6',
		},
	},
	{
		id: 'monokai',
		label: 'Monokai',
		source: 'https://github.com/microsoft/vscode/blob/873f8bca91f69cc6c82b5e17694cd0c9c413c8c8/extensions/theme-monokai/themes/monokai-color-theme.json',
		background: '#272822',
		foreground: '#f8f8f2',
		selection: '#878b9180',
		lineHighlight: '#3e3d32',
		cursor: '#f8f8f0',
		lineNumber: '#90908a',
		lineNumberActive: '#c2c2bf',
		widget: '#1e1f1c',
		tokens: {
			comment: '#88846f',
			keyword: '#f92672',
			string: '#e6db74',
			escape: '#ae81ff',
			number: '#ae81ff',
			constant: '#ae81ff',
			type: '#a6e22e',
			variable: '#f8f8f2',
			function: '#a6e22e',
			tag: '#f92672',
			attribute: '#a6e22e',
			property: { color: '#66d9ef', fontStyle: 'italic' },
			regexp: '#e6db74',
			operator: '#f92672',
		},
	},
	{
		id: 'nord',
		label: 'Nord',
		source: 'https://github.com/nordtheme/visual-studio-code/blob/8ead09822c02d0d49d0f764104505e5a34d3689f/themes/nord-color-theme.json',
		background: '#2e3440',
		foreground: '#d8dee9',
		selection: '#434c5ecc',
		lineHighlight: '#3b4252',
		cursor: '#d8dee9',
		lineNumber: '#4c566a',
		lineNumberActive: '#d8dee9',
		widget: '#2e3440',
		tokens: {
			comment: '#616e88',
			keyword: '#81a1c1',
			string: '#a3be8c',
			escape: '#ebcb8b',
			number: '#b48ead',
			constant: '#81a1c1',
			type: '#8fbcbb',
			variable: '#d8dee9',
			function: '#88c0d0',
			tag: '#81a1c1',
			attribute: '#8fbcbb',
			property: '#8fbcbb',
			regexp: '#ebcb8b',
			operator: '#81a1c1',
		},
	},
	{
		id: 'solarized-dark',
		label: 'Solarized Dark',
		source: 'https://github.com/microsoft/vscode/blob/873f8bca91f69cc6c82b5e17694cd0c9c413c8c8/extensions/theme-solarized-dark/themes/solarized-dark-color-theme.json',
		background: '#002b36',
		foreground: '#839496',
		selection: '#274642',
		lineHighlight: '#073642',
		cursor: '#d30102',
		lineNumberActive: '#949494',
		widget: '#00212b',
		tokens: {
			comment: { color: '#586e75', fontStyle: 'italic' },
			keyword: '#859900',
			string: '#2aa198',
			escape: '#cb4b16',
			number: '#d33682',
			constant: '#b58900',
			type: '#cb4b16',
			variable: '#268bd2',
			function: '#268bd2',
			tag: '#268bd2',
			attribute: '#93a1a1',
			property: '#859900',
			regexp: '#dc322f',
			operator: '#859900',
		},
	},
	{
		id: 'tokyo-night',
		label: 'Tokyo Night',
		source: 'https://github.com/enkia/tokyo-night-vscode-theme/blob/7c0f11eaef322f293621ca7befe462214b7ea468/themes/tokyo-night-color-theme.json',
		background: '#1a1b26',
		foreground: '#a9b1d6',
		selection: '#515c7e4d',
		lineHighlight: '#1e202e',
		cursor: '#c0caf5',
		lineNumber: '#363b54',
		lineNumberActive: '#787c99',
		widget: '#16161e',
		tokens: {
			comment: '#51597d',
			keyword: '#bb9af7',
			string: '#9ece6a',
			escape: '#89ddff',
			number: '#ff9e64',
			constant: '#ff9e64',
			type: '#c0caf5',
			variable: '#c0caf5',
			function: '#7aa2f7',
			tag: '#f7768e',
			attribute: '#bb9af7',
			property: '#0db9d7',
			regexp: '#b4f9f8',
			operator: '#89ddff',
		},
	},
	{
		id: 'one-light',
		label: 'One Light',
		source: 'https://github.com/akamud/vscode-theme-onelight/blob/5866e900db932d580e978a58db42f65cde07998b/themes/OneLight.json',
		background: '#fafafa',
		foreground: '#383a42',
		selection: '#e5e5e6',
		lineHighlight: '#383a420c',
		cursor: '#526fff',
		lineNumber: '#9d9d9f',
		lineNumberActive: '#383a42',
		widget: '#eaeaeb',
		tokens: {
			comment: { color: '#a0a1a7', fontStyle: 'italic' },
			keyword: '#a626a4',
			string: '#50a14f',
			escape: '#0184bc',
			number: '#986801',
			constant: '#986801',
			type: '#c18401',
			variable: '#e45649',
			function: '#4078f2',
			tag: '#e45649',
			attribute: '#986801',
			property: '#e45649',
			regexp: '#0184bc',
			operator: '#383a42',
		},
	},
	{
		id: 'quiet-light',
		label: 'Quiet Light',
		source: 'https://github.com/microsoft/vscode/blob/873f8bca91f69cc6c82b5e17694cd0c9c413c8c8/extensions/theme-quietlight/themes/quietlight-color-theme.json',
		background: '#f5f5f5',
		foreground: '#333333',
		selection: '#c9d0d9',
		lineHighlight: '#e4f6d4',
		cursor: '#54494b',
		lineNumber: '#6d705b',
		lineNumberActive: '#9769dc',
		tokens: {
			comment: { color: '#aaaaaa', fontStyle: 'italic' },
			keyword: '#4b69c6',
			string: '#448c27',
			escape: '#777777',
			number: '#9c5d27',
			constant: '#9c5d27',
			type: { color: '#7a3e9d', fontStyle: 'bold' },
			variable: '#7a3e9d',
			function: { color: '#aa3731', fontStyle: 'bold' },
			tag: '#4b69c6',
			property: '#9c5d27',
			regexp: '#4b69c6',
			operator: '#777777',
		},
	},
	{
		id: 'tokyo-night-light',
		label: 'Tokyo Night Light',
		source: 'https://github.com/enkia/tokyo-night-vscode-theme/blob/7c0f11eaef322f293621ca7befe462214b7ea468/themes/tokyo-night-light-color-theme.json',
		background: '#e6e7ed',
		foreground: '#343b59',
		selection: '#acb0bf40',
		lineHighlight: '#dcdee3',
		cursor: '#363c4d',
		lineNumber: '#9da0ab',
		lineNumberActive: '#363c4d',
		widget: '#d6d8df',
		tokens: {
			comment: '#888b94',
			keyword: '#65359d',
			string: '#385f0d',
			escape: '#363c4d',
			number: '#965027',
			constant: '#965027',
			type: '#343b58',
			variable: '#343b58',
			function: '#2959aa',
			tag: '#8c4351',
			attribute: '#65359d',
			property: '#006c86',
			regexp: '#3e6968',
			operator: '#006c86',
		},
	},
]

export function findTheme(id: string): EditorTheme | null {
	return EDITOR_THEMES.find((theme) => theme.id === id) ?? null
}

/** A stored id can outlive its theme; that must not leave the editor unstyled. */
export function resolveThemeChoice(id: string): string {
	return findTheme(id) === null ? DEFAULT_THEME : id
}
