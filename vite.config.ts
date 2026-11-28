import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig(({ mode }) => ({
	resolve: {
		// Monaco's exports map appends .js to every subpath, which makes its own
		// stylesheets unreachable by package name. See docs/bundle.md.
		alias: { 'monaco-vs': resolve(__dirname, 'node_modules/monaco-editor/esm/vs') },
	},

	// The app is served from /apps/source or /custom_apps/source depending on
	// the instance; relative URLs work in both.
	base: '',

	build: {
		// Nextcloud looks for scripts under js/ and styles under css/, so the app
		// root is the output root. Nothing but build output lives in either.
		outDir: '.',
		emptyOutDir: false,
		target: 'es2022',
		// 18 MB of maps have no business in an App Store package.
		sourcemap: mode !== 'production',
		rollupOptions: {
			input: {
				// The editor, and a small script the Files app loads on every list.
				main: resolve(__dirname, 'src/main.ts'),
				files: resolve(__dirname, 'src/files.ts'),
				// Personal settings > Source. See docs/ui.md, Einstellungen.
				settings: resolve(__dirname, 'src/settings.ts'),
			},
			output: {
				// Required, not stylistic: Monaco's core worker resolves its URL via
				// import.meta.url, which IIFE output leaves empty.
				format: 'es',
				// The .mjs extension is what makes Nextcloud emit type="module" and
				// attach a cache buster. See docs/milestone-1-spike.md, Nachtrag.
				entryFileNames: 'js/[name].mjs',
				chunkFileNames: 'js/chunk-[name]-[hash].js',
				assetFileNames: 'css/[name].[ext]',
			},
		},
	},

	worker: {
		format: 'es',
		rollupOptions: {
			output: {
				entryFileNames: 'js/[name].js',
				chunkFileNames: 'js/chunk-[name]-[hash].js',
			},
		},
	},
}))
