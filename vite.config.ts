import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
	// Relative Basis: die App liegt je nach Instanz unter /apps/source oder
	// /custom_apps/source. Relative URLs funktionieren in beiden Faellen.
	base: '',

	build: {
		outDir: 'js',
		emptyOutDir: true,
		target: 'es2022',
		sourcemap: true,
		rollupOptions: {
			input: resolve(__dirname, 'src/main.ts'),
			output: {
				// ES-Modul ist keine Stilfrage, sondern Voraussetzung: Monacos
				// editorWorkerService leitet seine Worker-URL aus import.meta.url
				// ab. Im IIFE-Format ist import.meta leer, der Worker startet
				// nicht, und Monaco faellt stumm auf den Hauptthread zurueck.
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
