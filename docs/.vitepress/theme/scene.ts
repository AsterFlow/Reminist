/** The drawing of the story: a tree that grows and the request that walks in it. */
type Key = 'root' | 'users' | 'id' | 'posts' | 'me' | 'list' | 'slug' | 'login'
interface Part { text: string, parent?: Key, column: number, row: number, value?: boolean, line: number }
interface Spot { x: number, y: number, w: number }
export type Colours = Record<'cell' | 'edge' | 'text' | 'signal' | 'on' | 'value' | 'wrong' | 'ground', string>

/** Line is the line of the code that adds the part. */
const PARTS: Record<Key, Part> = {
	root: { text: '/', column: 0, row: 1.5, line: 0 },
	users: { text: 'users/', parent: 'root', column: 1, row: 0.5, line: 0 },
	id: { text: ':id', parent: 'users', column: 2, row: 0, value: true, line: 0 },
	posts: { text: '/posts', parent: 'id', column: 3, row: 0, line: 0 },
	me: { text: 'me/edit', parent: 'users', column: 2, row: 1, line: 1 },
	list: { text: 'posts/', parent: 'root', column: 1, row: 2, line: 2 },
	slug: { text: ':slug', parent: 'list', column: 2, row: 2, value: true, line: 2 },
	login: { text: 'login', parent: 'root', column: 1, row: 3, line: 3 },
}
const KEYS = Object.keys(PARTS) as Key[]

/** When each line of the code appears, from 0 to 1 in the scroll. */
export const LINES = [0, 0.07, 0.16, 0.24, 0.39, 0.88, 0.92]
/** When each sentence appears. */
export const MOMENTS = [0, 0.2, 0.4, 0.6, 0.8]
/** The parts that the request visits. It goes back from me/edit. */
const WALK: [Key, number][] = [['root', 0.42], ['users', 0.5], ['me', 0.6], ['users', 0.7], ['id', 0.78], ['posts', 0.88]]
const ASK = '/users/me/posts'

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const mix = (from: number, to: number, part: number) => from + (to - from) * part
/** How much of the time between two places has passed, slow at both ends. */
function pass(at: number, from: number, to: number) {
	const part = clamp((at - from) / (to - from))
	return part * part * (3 - 2 * part)
}

export function paint(pen: CanvasRenderingContext2D, width: number, height: number, at: number, colours: Colours, family: string) {
	const small = width < 700
	const size = small ? 13 : Math.min(30, width / 52)
	const box = small ? { x: width * 0.05, y: height * 0.53, w: width * 0.9, h: height * 0.21 } : { x: width * 0.5, y: height * 0.33, w: width * 0.45, h: height * 0.46 }
	const letter = (scale: number, weight = 500) => { pen.font = `${weight} ${size * scale}px ${family}` }
	pen.clearRect(0, 0, width, height)
	pen.textBaseline = 'middle'
	letter(1)

	const wide = (key: Key) => pen.measureText(PARTS[key].text).width + size * 1.3
	const columns = [0, 1, 2, 3].map((column) => Math.max(...KEYS.filter((key) => PARTS[key].column === column).map(wide)))
	const gap = (box.w - columns.reduce((sum, one) => sum + one)) / 3
	const spots = {} as Record<Key, Spot>
	for (const key of KEYS) {
		const { column, row } = PARTS[key]
		spots[key] = { x: box.x + columns.slice(0, column).reduce((sum, one) => sum + one, 0) + gap * column, y: box.y + row * box.h / 3, w: wide(key) }
	}

	const lit: Partial<Record<Key, number>> = { root: pass(at, 0.41, 0.43), users: pass(at, 0.49, 0.51), id: pass(at, 0.77, 0.79), posts: pass(at, 0.87, 0.89) }
	const wrong = pass(at, 0.59, 0.61) * (1 - pass(at, 0.66, 0.7))
	const born = (key: Key) => {
		const { line, column } = PARTS[key]
		return line ? pass(at, LINES[line]! - 0.02 + column * 0.012, LINES[line]! + 0.025 + column * 0.012) : 1
	}

	for (const key of KEYS) {
		const { parent } = PARTS[key]
		const grown = born(key)
		if (!parent || !grown) continue
		const from = spots[parent]
		const to = spots[key]
		const start = from.x + from.w
		const half = (to.x - start) / 2
		const long = Math.hypot(to.x - start, to.y - from.y) * 1.3
		pen.beginPath()
		pen.moveTo(start, from.y)
		pen.bezierCurveTo(start + half, from.y, start + half, to.y, to.x, to.y)
		pen.setLineDash([long * grown, long * 2])
		pen.lineWidth = size * 0.13
		pen.strokeStyle = key === 'me' && wrong > 0.4 ? colours.wrong : (lit[key] ?? 0) > 0.4 ? colours.signal : colours.edge
		pen.stroke()
	}
	pen.setLineDash([])

	for (const key of KEYS) {
		const grown = born(key)
		if (!grown) continue
		const { value } = PARTS[key]
		const { x, y, w } = spots[key]
		const on = lit[key] ?? 0
		const compared = key === 'me' && wrong > 0.4
		const fill = compared ? colours.wrong : value ? colours.value : colours.signal
		pen.save()
		pen.globalAlpha = clamp(grown * 2)
		pen.translate(x + w / 2, y)
		pen.scale(0.6 + 0.4 * grown, 0.6 + 0.4 * grown)
		pen.beginPath()
		pen.roundRect(-w / 2, -size, w, size * 2, value ? size : size * 0.5)
		pen.fillStyle = colours.cell
		pen.fill()
		pen.globalAlpha *= on
		pen.fillStyle = fill
		pen.fill()
		pen.globalAlpha = clamp(grown * 2)
		pen.lineWidth = size * 0.09
		pen.strokeStyle = on > 0.5 || value || compared ? fill : colours.edge
		pen.stroke()
		pen.fillStyle = on > 0.5 ? colours.on : value ? colours.value : colours.text
		if (compared) {
			// The search only compares this text: the start is the same as in the request, and the end is not.
			const left = -pen.measureText('me/edit').width / 2
			pen.textAlign = 'left'
			pen.fillStyle = colours.signal
			pen.fillText('me/', left, 1)
			pen.fillStyle = colours.wrong
			pen.fillText('edit', left + pen.measureText('me/').width, 1)
		} else {
			pen.textAlign = 'center'
			pen.fillText(key === 'id' && at > 0.92 ? 'me' : PARTS[key].text, 0, 1)
		}
		pen.restore()
	}

	const step = WALK.findLastIndex(([, when]) => at >= when)
	if (at < 0.4 || at > 0.9) return
	const [from, when] = WALK[Math.max(0, step)]!
	const [to, then] = WALK[step + 1] ?? WALK[step]!
	const moved = step < 0 || to === from ? 0 : pass(at, when + 0.015, then)
	const [a, b] = [spots[from], spots[to]]
	letter(0.72, 600)
	const long = pen.measureText(ASK).width + size
	const left = Math.max(8, Math.min(width - long - 8, mix(a.x + a.w / 2, b.x + b.w / 2, moved) - long / 2))
	const top = mix(a.y, b.y, moved) - size * 1.75 - Math.sin(moved * Math.PI) * 24
	pen.globalAlpha = pass(at, 0.4, 0.415) * (1 - pass(at, 0.885, 0.9))
	pen.fillStyle = wrong > 0.4 ? colours.wrong : colours.text
	pen.beginPath()
	pen.roundRect(left, top - size * 0.65, long, size * 1.3, size * 0.65)
	pen.fill()
	pen.fillStyle = colours.ground
	pen.textAlign = 'left'
	pen.fillText(ASK, left + size * 0.5, top + 1)
	pen.globalAlpha = 1
}
