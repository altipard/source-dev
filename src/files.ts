/**
 * Registers Source in the Files app. Loaded on every file list, so it stays
 * free of the editor itself. See docs/file-actions.md.
 */
import { DefaultType, registerFileAction, type ActionContext, type ActionContextSingle } from '@nextcloud/files'
import { claimsByDefault, offersOpen } from './core/default-actions'

const ICON =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' +
	'<path fill="currentColor" d="M14.6 16.6 19.2 12l-4.6-4.6L16 6l6 6-6 6-1.4-1.4m-5.2 0L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4Z"/>' +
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
