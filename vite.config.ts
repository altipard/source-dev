import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
	// The app is served from /apps/source or /custom_apps/source depending on
	// the instance; relative URLs work in both.
	base: '',

	build: {
		outDir: 'js',
		emptyOutDir: true,
		target: 'es2022',
		sourcemap: true,
		rollupOptions: {
			input: resolve(__dirname, 'src/main.ts'),
			output: {
				// Required, not stylistic: Monaco's core worker resolves its URL via
				// import.meta.url, which IIFE output leaves empty.
				format: 'es',
				entryFileNames: 'main.js',
				chunkFileNames: 'chunk-[name]-[hash].js',
				assetFileNames: '[name].[ext]',
			},
		},
	},

	worker: {
		format: 'es',
		rollupOptions: {
			output: {
				entryFileNames: '[name].js',
				chunkFileNames: 'chunk-[name]-[hash].js',
			},
		},
	},
})
