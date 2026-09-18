/**
 * Registers Source in the Files app. Loaded on every file list, so it stays
 * free of the editor itself. See docs/file-actions.md.
 */
import { DefaultType, registerFileAction, type ActionContext, type ActionContextSingle } from '@nextcloud/files'
import { claimsByDefault, offersOpen } from './core/default-actions'

// Material Symbols "code", outlined — the guidelines rule out custom icons.
const ICON =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960">' +
	'<path fill="currentColor" d="M320-240 80-480l240-240 57 57-184 184 183 183-56 56Zm320 0-57-57 184-184-183-183 56-56 240 240-240 240Z"/>' +
	'</svg>'

function singleFile(context: ActionContext): { path: string; mime: string } | null {
	if (context.nodes.length !== 1) {
		return null
	}

	const node = context.nodes[0]
	return node.type === 'file' && typeof node.path === 'string'
		? { path: node.path, mime: node.mime ?? '' }
		: null
}

async function open(context: ActionContextSingle): Promise<null> {
	const path = context.nodes[0].path
	window.location.href = `${OC.generateUrl('/apps/source/')}?path=${encodeURIComponent(path)}`
	return null
}

registerFileAction({
	id: 'source-edit',
	displayName: () => 'Edit',
	iconSvgInline: () => ICON,
	default: DefaultType.DEFAULT,
	order: -50,
	enabled: (context) => {
		const file = singleFile(context)
		return file !== null && claimsByDefault(file.path)
	},
	exec: open,
})

registerFileAction({
	id: 'source-open',
	displayName: () => 'Edit in Source',
	iconSvgInline: () => ICON,
	order: 10,
	enabled: (context) => {
		const file = singleFile(context)
		return file !== null && !claimsByDefault(file.path) && offersOpen(file.path, file.mime)
	},
	exec: open,
})
