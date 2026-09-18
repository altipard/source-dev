export interface HostColors {
	background: string
	foreground: string
}

export function readHostColors(): HostColors {
	const style = getComputedStyle(document.body)
	return {
		background: style.getPropertyValue('--color-main-background'),
		foreground: style.getPropertyValue('--color-main-text'),
	}
}

/**
 * Nextcloud switches themes by swapping the variables on the document, and the
 * "default" theme follows the operating system without touching them at all.
 * Both paths have to be watched.
 */
export function onThemeChange(listener: () => void): () => void {
	const observer = new MutationObserver(listener)
	for (const node of [document.body, document.documentElement]) {
		observer.observe(node, { attributes: true, attributeFilter: ['class', 'data-themes', 'data-theme', 'style'] })
	}

	const system = window.matchMedia('(prefers-color-scheme: dark)')
	system.addEventListener('change', listener)

	return () => {
		observer.disconnect()
		system.removeEventListener('change', listener)
	}
}
