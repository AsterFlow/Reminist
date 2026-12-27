import { Reminist } from 'reminist'

/** A request of the wheel: its route and the last part of its path. */
export interface Ask {
	route: string
	text: string
	value: string
}

const ask = (route: string, value = ''): Ask => ({ route, text: route.replace(/:\w+$/, ''), value })

export const ASKS = [ask('/users/:id', '42'), ask('/login'), ask('/posts/:post', '815'), ask('/files/:file', 'cv.pdf'), ask('/cart'), ask('/orders/:order', '1204'), ask('/search'), ask('/help/:topic', 'refunds')]
export const ROUTES = ['/users/:id', '/login', '/posts/:post', '/search', '/files/:file', '/profile', '/orders/:order', '/settings', '/cart', '/help/:topic']

const router = new Reminist({ keys: ['GET'] })
for (const route of ROUTES) router.add('GET', route, route)

/** Different values for the same route, so that a search never repeats the last path. */
const paths = ASKS.map(({ text, value }) => value ? [text + value, ...Array.from({ length: 63 }, (_, index) => `${text}${index * 37 + 100}`)] : [text])

/** The time that one part of a measure takes. It is shorter than a frame, so the page keeps moving. */
const PART = 5
const PARTS = 3
let found = 0

function part(list: string[]) {
	const start = performance.now()
	let count = 0
	let spent = 0
	while (spent < PART && count < 400_000) {
		for (let turn = 0; turn < 500; turn++) if (router.find('GET', list[turn % list.length]!).node) found++
		count += 500
		spent = performance.now() - start
	}
	return { count, spent }
}

const frame = () => new Promise(requestAnimationFrame)

/** Lets the browser optimize the search before the first measure, with every route. */
export async function warm() {
	for (const list of [...paths, ...paths]) { part(list); await frame() }
}

/** The average time of one search in this browser, or null when its clock is too coarse to tell. */
export async function measure(index: number): Promise<{ time: number, count: number } | null> {
	let count = 0
	let spent = 0
	for (let turn = 0; turn < PARTS; turn++) {
		await frame()
		const one = part(paths[index]!)
		if (one.spent < PART / 2 || one.spent > PART * 10) return null
		count += one.count
		spent += one.spent
	}
	return found ? { time: spent * 1e6 / count, count } : null
}

/** The routes of the story, and requests for each one of them. */
export const STORY = ['/users/:id/posts', '/users/me/edit', '/posts/:slug', '/login'] as const
const tale = new Reminist({ keys: ['GET'] })
for (const route of STORY) tale.add('GET', route, route)
const asks = Array.from({ length: 64 }, (_, index) => [`/users/${index * 37}/posts`, '/users/me/posts', `/posts/${index * 53}`, '/login'][index % 4]!)

/** Milliseconds of searches in one frame of every two, and how much of the past counts for the speed. */
const SHARE = 2
const WINDOW = 1500
/** A frame that takes longer than this means that the computer is busy, so the searches wait. */
const SLOW = 30
const PATIENCE = 500

/** Searches a little at a time, only while it is started, and tells the speed and the total four times per second. */
export function run(tell: (speed: number, total: number) => void) {
	let total = 0
	let last = 0
	let asked = 0
	let before = 0
	let until = 0
	let skip = false
	let past: { at: number, count: number, spent: number }[] = []
	const step = (at: number) => {
		asked = requestAnimationFrame(step)
		if (before && at - before > SLOW) until = at + PATIENCE
		before = at
		skip = !skip
		if (skip || at < until) return
		const start = performance.now()
		let count = 0
		let spent = 0
		while (spent < SHARE && count < 100_000) {
			for (let turn = 0; turn < 500; turn++) if (tale.find('GET', asks[turn % 64]!).node) found++
			count += 500
			spent = performance.now() - start
		}
		total += count
		past.push({ at, count, spent })
		if (at - last > 250) {
			last = at
			past = past.filter((one) => at - one.at < WINDOW)
			const time = past.reduce((sum, one) => sum + one.spent, 0)
			if (time > 20) tell(past.reduce((sum, one) => sum + one.count, 0) / time * 1000, total)
		}
	}
	return {
		start: () => { cancelAnimationFrame(asked); past = []; before = 0; asked = requestAnimationFrame(step) },
		stop: () => cancelAnimationFrame(asked),
	}
}
