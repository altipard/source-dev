import { defineConfig } from 'vitest/config'

export default defineConfig({
	test: {
		include: ['src/**/*.test.ts'],
		// Files that need a DOM opt in with `// @vitest-environment jsdom`.
		environment: 'node',
	},
})
