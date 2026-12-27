import { Reminist } from 'reminist'

/** A segment of the routes, as it is drawn. */
export interface Cell {
	/** The text of the routes up to here, such as `/users/:id`. The root is an empty text. */
	id: string
	text: string
	parent: Cell | null
	children: Cell[]
	depth: number
	kind: 'text' | 'value' | 'rest'
	/** Which of the colours of the values it has. */
	tint: number
	/** A route ends here. */
	ends: boolean
	/** The routes that pass here. */
	routes: string[]
}

/** Parameters, and the text between them. */
const TOKENS = /:[^/]+|\[+[^\]]*\]+|\*|[^:[*]+/g

const segmentsOf = (route: string) => route.split('/').filter(Boolean)

const newRoot = (): Cell => ({ id: '', text: '/', parent: null, children: [], depth: 0, kind: 'text', tint: 0, ends: false, routes: [] })

/** The routes joined by their letters: the tree that the library searches. */
function byLetters(routes: readonly string[]): Cell {
	const root = newRoot()
	for (const route of routes) {
		let cell = root
		let id = '/'
		let tint = 0
		for (const token of segmentsOf(route).join('/').match(TOKENS) ?? []) {
			const kind = !/^[:[*]/.test(token) ? 'text' : token === '*' || token.includes('...') ? 'rest' : 'value'
			let left = token
			while (left) {
				let child = cell.children.find((other) => kind === 'text' ? other.kind === 'text' && other.text[0] === left[0] : other.text === left)
				if (!child) {
					child = { ...newRoot(), id: id + left, text: left, parent: cell, kind, tint }
					cell.children.push(child)
				}
				let same = 0
				while (same < child.text.length && child.text[same] === left[same]) same++
				if (same < child.text.length) {
					const shared: Cell = { ...newRoot(), id: id + child.text.slice(0, same), text: child.text.slice(0, same), parent: cell, children: [child], routes: [...child.routes] }
					cell.children[cell.children.indexOf(child)] = shared
					child.text = child.text.slice(same)
					child.parent = shared
					child = shared
				}
				child.routes.push(route)
				id += child.text
				left = left.slice(same)
				cell = child
			}
			if (kind !== 'text') tint = (tint + 1) % 4
		}
		cell.ends = true
	}
	return root
}

/** The parts of the tree, each one after its parent. */
export function draw(routes: readonly string[]): Cell[] {
	const cells: Cell[] = []
	const collect = (cell: Cell, depth: number) => {
		cell.depth = depth
		cells.push(cell)
		for (const child of cell.children) collect(child, depth + 1)
	}
	collect(byLetters(routes), 0)
	return cells
}

/** One move of the search between two cells. */
export interface Hop { from: string, to: string, back: boolean }

export interface Search {
	hops: Hop[]
	/** The route found; null when there is none. */
	route: string | null
	params: { name: string, value: string }[]
}

export function createRouter(routes: readonly string[]): Reminist<Record<string, unknown>, ['GET']> {
	const router = new Reminist({ keys: ['GET'] }) as unknown as Reminist<Record<string, unknown>, ['GET']>
	for (const route of routes) router.add('GET', route, route)
	return router
}

/** The answer comes from the library, and the moves come from the same walk on the drawing. */
export function search(routes: readonly string[], path: string): Search {
	const [root] = draw(routes)
	const text = path.replace(/^\/|\/$/g, '')
	const hops: Hop[] = []

	const enter = (from: Cell, cell: Cell, at: number): string | null => {
		hops.push({ from: from.id, to: cell.id, back: false })
		const route = walk(cell, at)
		if (route === null) hops.push({ from: cell.id, to: from.id, back: true })
		return route
	}
	const walk = (cell: Cell, at: number): string | null => {
		if (at >= text.length && cell.ends) return cell.routes.find((route) => `/${segmentsOf(route).join('/')}` === cell.id) ?? '/'
		for (const child of cell.children) {
			if (child.kind !== 'text') continue
			const optional = `${text.slice(at)}/` === child.text && child.children.some((next) => next.text.startsWith('[['))
			if (!optional && !text.startsWith(child.text, at)) continue
			const route = enter(cell, child, at + child.text.length)
			if (route !== null) return route
		}
		for (const child of cell.children) {
			if (child.kind === 'text') continue
			const end = child.kind === 'rest' ? text.length : text.indexOf('/', at)
			const value = text.slice(at, end < 0 ? text.length : end)
			if (!value && !child.text.startsWith('[[')) continue
			const route = enter(cell, child, at + value.length)
			if (route !== null) return route
		}
		return null
	}
	if (root) walk(root, 0)
	const { node, params } = createRouter(routes).find('GET', path)
	return { hops, route: node ? String(node.store) : null, params: Object.entries(params).map(([name, value]) => ({ name, value: String(value) })) }
}
