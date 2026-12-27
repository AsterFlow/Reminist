<script setup lang="ts">
import { useData } from 'vitepress'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { createRouter, draw, search, type Cell } from './network'
import { SETS, english, portuguese } from './texts'
import { grow, move, widthOf, type Body } from './web'

const { lang } = useData()
const texts = computed(() => lang.value === 'pt-BR' ? portuguese : english)

const VALUES = ['42', '7', 'ana', '815', 'elis', '1204']
/** Milliseconds from one part to the next, and between the requests that the page sends alone. */
const HOP = 240
const REST = 1700

const picked = ref(0)
const routes = ref<string[]>([...SETS[0].routes])
const cells = computed(() => draw(routes.value))
const field = ref('')
const problem = ref('')
const path = ref('')
const lit = ref<Set<string>>(new Set())
const result = shallowRef<{ route: string | null, params: { name: string, value: string }[] } | null>(null)

const stage = ref<SVGSVGElement>()
const dot = ref<SVGCircleElement>()
let bodies = new Map<string, Body>()
let trip: { stops: string[], at: number } | null = null
let held: Body | null = null
let moved = 0
let rest = 0
let turn = 0
let mine = false
let asked = 0
let last = 0
let calm = false
let stop = () => {}

const root = () => cells.value.find(({ parent }) => !parent)!.id
const whole = (cell: Cell): string => (cell.parent ? whole(cell.parent) : '') + cell.text
const sample = (route: string) => route
	.replace(/\[\[?\.{3}\w+\]?\]|\*/g, 'photo.png')
	.replace(/:~?\w+|\[\[?\w+\]?\]/g, () => VALUES[turn++ % VALUES.length]!)

function send(text: string) {
	path.value = `/${text.trim().replace(/^\/+/, '')}`
	result.value = null
	lit.value = new Set()
	trip = { stops: [root(), ...search(routes.value, path.value).hops.map(({ to }) => to)], at: 0 }
	if (calm) arrive()
	else wake()
}

function arrive() {
	if (!trip) return
	lit.value = new Set(trip.stops)
	trip = null
	const { route, params } = search(routes.value, path.value)
	result.value = { route, params }
	rest = REST
}

/** Changes the routes, and keeps the parts that both sets have. */
async function change(next: string[]) {
	routes.value = next
	trip = null
	lit.value = new Set()
	result.value = null
	rest = 700
	const { clientWidth, clientHeight } = stage.value!
	bodies = grow(cells.value, bodies, clientWidth, clientHeight)
	await nextTick()
	wake()
}

function pick(index: number) {
	picked.value = index
	problem.value = ''
	mine = false
	path.value = ''
	void change([...SETS[index]!.routes])
}

function add() {
	if (!field.value.trim()) return
	const route = `/${field.value.trim().replace(/^\/+/, '')}`
	if (routes.value.includes(route)) { problem.value = texts.value.exists; return }
	try { createRouter([...routes.value, route]) } catch { problem.value = texts.value.conflict; return }
	field.value = ''
	mine = true
	void change([...routes.value, route])
}

function drag(event: PointerEvent) {
	if (!held) return
	const { left, top } = stage.value!.getBoundingClientRect()
	moved += Math.abs(event.movementX) + Math.abs(event.movementY)
	held.x = event.clientX - left
	held.y = event.clientY - top
	held.speedX = event.movementX * 30
	held.speedY = event.movementY * 30
	wake()
}
function hold(event: PointerEvent, id: string) {
	held = bodies.get(id) ?? null
	moved = 0
	;(event.currentTarget as Element).setPointerCapture(event.pointerId)
}
function drop(cell: Cell) {
	held = null
	if (moved > 6) return
	mine = true
	send(sample(cell.ends ? whole(cell) : cell.routes[0] ?? whole(cell)))
}

const nodes = new Map<string, SVGGElement>()
const lines = new Map<string, SVGLineElement>()
const keep = <T>(map: Map<string, T>, id: string, element: unknown) => { if (element) map.set(id, element as T); else map.delete(id) }

function show() {
	const near = 0.62 + 0.38 * Math.min(1, stage.value!.clientWidth / 1100)
	for (const [id, { x, y, size, parent }] of bodies) {
		nodes.get(id)?.setAttribute('transform', `translate(${x} ${y}) scale(${size * near})`)
		const line = lines.get(id)
		if (!line || !parent) continue
		line.setAttribute('x1', `${parent.x}`)
		line.setAttribute('y1', `${parent.y}`)
		line.setAttribute('x2', `${x}`)
		line.setAttribute('y2', `${y}`)
	}
}

function travel(passed: number) {
	if (!trip) return
	trip.at += passed * 1000 / HOP
	const index = Math.floor(trip.at)
	const [here, next] = trip.stops.slice(index, index + 2)
	const from = here === undefined ? undefined : bodies.get(here)
	const to = next === undefined ? undefined : bodies.get(next)
	if (from && !lit.value.has(from.cell.id)) lit.value = new Set([...lit.value, from.cell.id])
	if (!from || !to) { arrive(); return }
	const part = trip.at - index
	dot.value?.setAttribute('cx', `${from.x + (to.x - from.x) * part}`)
	dot.value?.setAttribute('cy', `${from.y + (to.y - from.y) * part}`)
}

function step(now: number) {
	const passed = Math.min(0.025, (now - last) / 1000)
	last = now
	const { clientWidth, clientHeight } = stage.value!
	const fastest = move(bodies, passed, clientWidth, clientHeight, held)
	travel(passed)
	show()
	dot.value?.classList.toggle('on', !!trip)
	if (!trip && !mine && !calm && (rest -= passed * 1000) <= 0) send(SETS[picked.value]!.paths[turn++ % SETS[picked.value]!.paths.length]!)
	asked = trip || held || fastest > 1 || (!mine && !calm) ? requestAnimationFrame(step) : 0
}
function wake() {
	if (asked) return
	last = performance.now()
	asked = requestAnimationFrame(step)
}

onMounted(() => {
	calm = matchMedia('(prefers-reduced-motion: reduce)').matches
	const { clientWidth, clientHeight } = stage.value!
	bodies = grow(cells.value, bodies, clientWidth, clientHeight)
	rest = 900
	const sight = new IntersectionObserver(([entry]) => {
		if (entry?.isIntersecting) { wake(); return }
		cancelAnimationFrame(asked)
		asked = 0
	})
	sight.observe(stage.value!)
	const size = new ResizeObserver(wake)
	size.observe(stage.value!)
	stop = () => { sight.disconnect(); size.disconnect(); cancelAnimationFrame(asked) }
})
onBeforeUnmount(() => stop())
</script>

<template>
	<div class="play">
		<div class="bar">
			<div class="sets"><button v-for="(name, index) in texts.sets" :key="name" type="button" :aria-pressed="picked === index" @click="pick(index)">{{ name }}</button></div>
			<form @submit.prevent="add">
				<input v-model="field" :aria-label="texts.route" :aria-invalid="!!problem" placeholder="/events/:id" spellcheck="false" autocomplete="off" @input="problem = ''">
				<button>{{ texts.add }}</button>
				<p role="alert">{{ problem }}</p>
			</form>
		</div>
		<ul>
			<li v-for="route in routes" :key="route" :class="{ on: result?.route === route }">
				<button type="button" @click="mine = true; send(sample(route))">{{ route }}</button><button v-if="routes.length > 1" type="button" class="x" :aria-label="texts.remove(route)" @click="mine = true; change(routes.filter((one) => one !== route))">×</button>
			</li>
		</ul>
		<svg ref="stage" role="img" :aria-label="texts.web">
			<g><template v-for="cell in cells" :key="cell.id"><line v-if="cell.parent" :ref="(element) => keep(lines, cell.id, element)" :class="{ on: lit.has(cell.id) }" /></template></g>
			<circle ref="dot" r="10" />
			<g>
				<g v-for="cell in cells" :key="cell.id" :ref="(element) => keep(nodes, cell.id, element)" class="node" :class="{ value: cell.kind !== 'text', end: cell.ends, on: lit.has(cell.id) }" transform="scale(0)" @pointerdown="hold($event, cell.id)" @pointermove="drag" @pointerup="drop(cell)" @pointercancel="held = null">
					<rect :x="-widthOf(cell) / 2" y="-20" :width="widthOf(cell)" height="40" :rx="cell.kind === 'text' ? 11 : 20" />
					<text>{{ cell.text }}</text>
				</g>
			</g>
		</svg>
		<form class="ask" @submit.prevent="mine = true; send(path)">
			<input v-model="path" :aria-label="texts.request" placeholder="/users/42" spellcheck="false" autocomplete="off" @focus="mine = true">
			<button>{{ texts.send }}</button>
			<p aria-live="polite"><template v-if="result"><b :class="{ none: !result.route }">{{ result.route ?? texts.none }}</b><i v-for="{ name, value } in result.params" :key="name">{{ name }} = {{ value }}</i></template><span v-else>{{ texts.hint }}</span></p>
		</form>
	</div>
</template>

<style scoped>
.play {
	display: grid;
	grid-template-rows: auto auto 1fr auto;
	gap: 14px;
	height: max(620px, calc(100vh - var(--vp-nav-height) - 190px));
	padding: 20px;
	border: 1px solid var(--net-line);
	border-radius: 20px;
	background: var(--net-ground);
	color: var(--net-text);
}

.bar,
form,
.sets,
ul,
li {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
}

.bar { justify-content: space-between; }

form { position: relative; align-items: center; }

.bar form p {
	position: absolute;
	z-index: 1;
	top: calc(100% + 4px);
	right: 0;
	margin: 0;
	font-size: 0.875rem;
	color: var(--net-wrong);
}

button,
input {
	min-height: 40px;
	padding: 0 16px;
	border: 1.5px solid var(--net-line);
	border-radius: 99px;
	font-size: 0.9375rem;
	font-weight: 500;
	transition: background-color 0.2s, border-color 0.2s;
}

button:hover,
button[aria-pressed='true'] {
	border-color: var(--net-signal);
	background: var(--net-cell);
}

input {
	width: 190px;
	border-radius: 12px;
	background: var(--net-cell);
	font-family: var(--vp-font-family-mono);
}

input:focus { border-color: var(--net-signal); }

ul {
	margin: 0;
	padding: 0;
	list-style: none;
	font-family: var(--vp-font-family-mono);
}

li {
	flex-wrap: nowrap;
	gap: 0;
	border-radius: 8px;
	background: var(--net-cell);
	color: var(--net-soft);
	transition: background-color 0.2s, color 0.2s;
}

li button {
	min-height: 32px;
	padding: 0 4px 0 12px;
	border: 0;
	font-size: 0.8125rem;
}

li button:hover { color: var(--net-text); }
li .x { min-width: 30px; padding: 0 10px 0 6px; }
li.on { background: var(--net-signal); color: var(--net-on); }
li.on button:hover { background: none; color: var(--net-on); }

svg {
	width: 100%;
	height: 100%;
	min-height: 0;
	overflow: visible;
}

line {
	stroke: var(--net-edge);
	stroke-width: 2.5;
	transition: stroke 0.2s;
}

line.on { stroke: var(--net-signal); }

circle { fill: var(--tint-0); opacity: 0; }
circle.on { opacity: 1; }

.node { cursor: grab; touch-action: none; }
.node:active { cursor: grabbing; }

.node rect {
	fill: var(--net-cell);
	stroke: var(--net-edge);
	stroke-width: 1.5;
	transition: fill 0.2s, stroke 0.2s;
}

.node.end rect { stroke: var(--net-signal); stroke-width: 3; }
.node.value rect { stroke: var(--tint-0); }
.node.on rect { fill: var(--net-signal); stroke: var(--net-signal); }
.node.value.on rect { fill: var(--tint-0); stroke: var(--tint-0); }

.node text {
	fill: var(--net-text);
	font: 500 18px var(--vp-font-family-mono);
	text-anchor: middle;
	dominant-baseline: central;
	pointer-events: none;
	transition: fill 0.2s;
}

.node.value text { fill: var(--tint-0); }
.node.on text { fill: var(--net-on); }

.ask input { width: min(320px, 60vw); font-size: 1rem; }

.ask p {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	align-items: center;
	min-height: 40px;
	margin: 0;
}

.ask span { font-size: 0.9375rem; color: var(--net-soft); }

.ask b,
.ask i {
	padding: 4px 12px;
	border-radius: 9px;
	font: 500 1rem var(--vp-font-family-mono);
}

.ask b { background: var(--net-signal); color: var(--net-on); }
.ask b.none { background: none; box-shadow: inset 0 0 0 1.5px var(--net-wrong); color: var(--net-wrong); }
.ask i { box-shadow: inset 0 0 0 1.5px var(--tint-0); color: var(--tint-0); }

@media (max-width: 700px) {
	.play { height: auto; padding: 14px; }
	svg { height: 440px; }
	.bar form input { flex: 1; width: 0; min-width: 150px; }
	.ask p { min-height: 80px; align-content: start; }
}
</style>
