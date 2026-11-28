export interface Rgb {
	red: number
	green: number
	blue: number
}

export type ThemeKind = 'light' | 'dark'

/**
 * Below this luminance, white text reads better than black.
 * See docs/theme.md for where the number comes from.
 */
const DARK_BELOW = 0.1791

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i
const RGB = /^rgba?\(\s*(\d+)\s*[,\s]\s*(\d+)\s*[,\s]\s*(\d+)/i

export function parseColor(value: string): Rgb | null {
	const text = value.trim()

	const hex = HEX.exec(text)
	if (hex !== null) {
		const digits = hex[1]
		const wide = digits.length === 3 ? digits.replace(/./g, (d) => d + d) : digits
		return {
			red: parseInt(wide.slice(0, 2), 16),
			green: parseInt(wide.slice(2, 4), 16),
			blue: parseInt(wide.slice(4, 6), 16),
		}
	}

	const rgb = RGB.exec(text)
	return rgb === null
		? null
		: { red: Number(rgb[1]), green: Number(rgb[2]), blue: Number(rgb[3]) }
}

export function relativeLuminance({ red, green, blue }: Rgb): number {
	const channel = (value: number): number => {
		const scaled = value / 255
		return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
	}

	return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)
}

/**
 * Derived from the background colour rather than the instance's theme name:
 * Nextcloud reports "default" for a theme that follows the operating system,
 * which says nothing about what is actually on screen.
 */
export function themeKindFor(background: string): ThemeKind {
	const color = parseColor(background)
	if (color === null) {
		return 'light'
	}

	return relativeLuminance(color) < DARK_BELOW ? 'dark' : 'light'
}

export function toHex({ red, green, blue }: Rgb): string {
	const pair = (value: number): string => value.toString(16).padStart(2, '0')
	return `#${pair(red)}${pair(green)}${pair(blue)}`
}

/** Monaco throws on a colour it cannot parse, so nothing unchecked reaches it. */
export function normalizeColor(value: string): string | null {
	const color = parseColor(value)
	return color === null ? null : toHex(color)
}

/** WCAG's contrast ratio; an unreadable colour counts as no contrast. */
export function contrastRatio(first: string, second: string): number {
	const a = parseColor(first)
	const b = parseColor(second)
	if (a === null || b === null) {
		return 1
	}

	const [light, dark] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
	return (light + 0.05) / (dark + 0.05)
}
