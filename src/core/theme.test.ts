import { describe, expect, it } from 'vitest'
import { contrastRatio, normalizeColor, parseColor, relativeLuminance, themeKindFor, toHex } from './theme'

describe('parseColor', () => {
	it('reads the notations Nextcloud uses for its colour variables', () => {
		expect(parseColor('#171717')).toEqual({ red: 23, green: 23, blue: 23 })
		expect(parseColor('rgb(255, 255, 255)')).toEqual({ red: 255, green: 255, blue: 255 })
	})

	it('expands the short hexadecimal form', () => {
		expect(parseColor('#fff')).toEqual({ red: 255, green: 255, blue: 255 })
	})

	it('ignores case and surrounding whitespace', () => {
		expect(parseColor('  #EbEbEb ')).toEqual({ red: 235, green: 235, blue: 235 })
	})

	it('ignores the alpha channel, which says nothing about brightness here', () => {
		expect(parseColor('rgba(0, 0, 0, 0.5)')).toEqual({ red: 0, green: 0, blue: 0 })
	})

	it('reports anything else as unreadable instead of guessing', () => {
		expect(parseColor('var(--color-main-background)')).toBeNull()
		expect(parseColor('')).toBeNull()
		expect(parseColor('#12345')).toBeNull()
	})
})

describe('relativeLuminance', () => {
	it('spans the full range between black and white', () => {
		expect(relativeLuminance({ red: 0, green: 0, blue: 0 })).toBeCloseTo(0, 5)
		expect(relativeLuminance({ red: 255, green: 255, blue: 255 })).toBeCloseTo(1, 5)
	})

	it('weighs green more heavily than blue, as perception does', () => {
		const green = relativeLuminance({ red: 0, green: 255, blue: 0 })
		const blue = relativeLuminance({ red: 0, green: 0, blue: 255 })
		expect(green).toBeGreaterThan(blue)
	})
})

describe('themeKindFor', () => {
	it('recognises the background of a dark Nextcloud', () => {
		expect(themeKindFor('#171717')).toBe('dark')
	})

	it('recognises the background of a light Nextcloud', () => {
		expect(themeKindFor('#ffffff')).toBe('light')
		expect(themeKindFor('#f5f5f5')).toBe('light')
	})

	it('decides by which text colour would read better, not by halfway brightness', () => {
		// Mid grey is below half luminance but still carries black text better.
		expect(themeKindFor('#808080')).toBe('light')
		expect(themeKindFor('#595959')).toBe('dark')
	})

	it('falls back to light when the colour cannot be read', () => {
		expect(themeKindFor('var(--whatever)')).toBe('light')
		expect(themeKindFor('')).toBe('light')
	})
})

describe('toHex', () => {
	it('gives back the notation Monaco insists on', () => {
		expect(toHex({ red: 23, green: 23, blue: 23 })).toBe('#171717')
	})

	it('pads single digits, which Monaco rejects', () => {
		expect(toHex({ red: 0, green: 5, blue: 255 })).toBe('#0005ff')
	})
})

describe('normalizeColor', () => {
	it('converts whatever Nextcloud reports into Monaco’s notation', () => {
		expect(normalizeColor('rgb(23, 23, 23)')).toBe('#171717')
		expect(normalizeColor('#FFF')).toBe('#ffffff')
	})

	it('reports an unreadable colour rather than passing it on', () => {
		// Monaco throws on a malformed colour and takes the whole editor with it.
		expect(normalizeColor('inherit')).toBeNull()
	})
})

describe('contrastRatio', () => {
	it('spans 1:1 to 21:1, as WCAG defines it', () => {
		expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
		expect(contrastRatio('#777777', '#777777')).toBeCloseTo(1, 5)
	})

	it('does not care which colour is the text', () => {
		expect(contrastRatio('#ffffff', '#767676')).toBeCloseTo(contrastRatio('#767676', '#ffffff'), 10)
	})

	it('reports an unreadable colour as no contrast at all', () => {
		expect(contrastRatio('inherit', '#ffffff')).toBe(1)
	})
})
