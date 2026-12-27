import type { Cell } from './network'

/** A part of the web that moves: springs hold it near its parent, and every part pushes the others away. */
export interface Body {
	cell: Cell
	parent: Body | null
	x: number
	y: number
	width: number
	speedX: number
	speedY: number
	/** From 0, when the part is born, to 1. */
	size: number
}

const PUSH = 2.6e8
const PULL = 26
const LENGTH = 46
const FRICTION = 0.9
const LETTER = 10.8

export const widthOf = ({ text }: Cell) => text.length * LETTER + 30

/** Keeps the parts that stay, and puts the new ones around their parents. */
export function grow(cells: readonly Cell[], old: Map<string, Body>, width: number, height: number) {
	const bodies = new Map<string, Body>()
	const leaves = cells.filter(({ children }) => !children.length)
	const angle = (cell: Cell): number => cell.children.length
		? cell.children.reduce((sum, child) => sum + angle(child), 0) / cell.children.length
		: leaves.indexOf(cell) / leaves.length * Math.PI * 2 - Math.PI * 0.8
	for (const cell of cells) {
		const parent = cell.parent ? bodies.get(cell.parent.id) ?? null : null
		const before = old.get(cell.id)
		const far = cell.depth * 0.15
		bodies.set(cell.id, before ? { ...before, cell, parent } : {
			cell, parent, width: widthOf(cell), speedX: 0, speedY: 0, size: 0,
			x: old.size && parent ? parent.x + Math.cos(angle(cell)) * 40 : width * (0.5 + Math.cos(angle(cell)) * far),
			y: old.size && parent ? parent.y + Math.sin(angle(cell)) * 40 : height * (0.5 + Math.sin(angle(cell)) * far),
		})
	}
	return bodies
}

/** Moves every part. Returns how fast the fastest one is. */
export function move(bodies: Map<string, Body>, passed: number, width: number, height: number, held: Body | null) {
	const all = [...bodies.values()]
	const near = Math.min(1, width / 1100)
	let fastest = 0
	const forces = all.map((one) => {
		let x = (width / 2 - one.x) * 2
		let y = (height / 2 - one.y) * 5
		for (const other of all) {
			if (other === one) continue
			const farX = one.x - other.x
			const farY = (one.y - other.y) * 1.5
			const square = Math.max(900, farX * farX + farY * farY)
			const push = PUSH * near * near / square / Math.sqrt(square) / 9
			x += farX * push
			y += farY * push
			if (one.parent !== other && other.parent !== one) continue
			const long = Math.hypot(farX, farY / 1.5) || 1
			const pull = (long - ((one.width + other.width) / 2 + LENGTH) * near) * PULL / long
			x -= farX * pull
			y -= farY / 1.5 * pull
		}
		return { x, y }
	})
	all.forEach((one, index) => {
		one.size += (1 - one.size) * Math.min(1, passed * 9)
		if (one === held) return
		one.speedX = (one.speedX + forces[index]!.x * passed) * FRICTION
		one.speedY = (one.speedY + forces[index]!.y * passed) * FRICTION
		one.x = Math.max(one.width / 2, Math.min(width - one.width / 2, one.x + one.speedX * passed))
		one.y = Math.max(24, Math.min(height - 24, one.y + one.speedY * passed))
		fastest = Math.max(fastest, Math.abs(one.speedX), Math.abs(one.speedY), (1 - one.size) * 100)
	})
	return fastest
}
