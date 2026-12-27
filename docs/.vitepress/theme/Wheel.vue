<script setup lang="ts">
import { useData } from 'vitepress'
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { ASKS, ROUTES, measure, warm } from './clock'

defineProps<{ label: string, measured: string }>()

const { lang } = useData()
const SLICE = 360 / ROUTES.length

/** Milliseconds of the spin, of the answer on the screen, and of the exit of the path. */
const SPIN = 720
const REST = 1050
const EXIT = 170

const at = ref(0)
const won = ref(true)
const leaving = ref(false)
const turn = ref(0)
const now = ref<{ time: number, count: number } | null>(null)
/** The last time of each route. */
const times = reactive<Record<string, number>>({})
const box = ref<HTMLElement>()
const axis = ref<HTMLElement>()

const number = (value: number, digits = 0) => value.toLocaleString(lang.value, { maximumFractionDigits: digits })
const wait = (time: number) => new Promise((done) => setTimeout(done, time))

let alive = true
let seen = false
let wake: (() => void) | undefined
let sight: IntersectionObserver | undefined

function spin(goal: number) {
	const from = turn.value
	const to = Math.ceil((from + 300 - goal * SLICE) / 360) * 360 + goal * SLICE
	return axis.value!.animate([{ transform: `rotateX(${from}deg)` }, { transform: `rotateX(${to + 5}deg)`, offset: 0.8 }, { transform: `rotateX(${to}deg)` }], { duration: SPIN, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }).finished.finally(() => { turn.value = to })
}

async function read() {
	const { route } = ASKS[at.value]!
	const result = await measure(at.value)
	if (result) times[route] = result.time
	return result
}

onMounted(async () => {
	sight = new IntersectionObserver(([entry]) => {
		seen = entry?.isIntersecting ?? false
		if (seen) wake?.()
	})
	sight.observe(box.value!)
	await wait(300)
	await warm()
	now.value = await read()
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
	await wait(REST)
	while (alive) {
		if (!seen) await new Promise<void>((done) => { wake = done })
		leaving.value = true
		await wait(EXIT)
		won.value = false
		at.value = (at.value + 1) % ASKS.length
		leaving.value = false
		const result = await read()
		if (!alive) return
		await spin(ROUTES.indexOf(ASKS[at.value]!.route))
		now.value = result
		won.value = true
		await wait(REST)
	}
})
onBeforeUnmount(() => { alive = false; wake?.(); sight?.disconnect() })
</script>

<template>
	<div ref="box" class="wheel">
		<div class="ask" aria-hidden="true">
			<p class="path" :class="{ leaving }">
				<span v-for="(letter, index) in ASKS[at]!.text + ASKS[at]!.value" :key="`${at} ${index}`" :class="{ value: index >= ASKS[at]!.text.length }" :style="{ '--k': index }">{{ letter }}</span>
			</p>
			<p class="time" :class="{ shown: now && won && !leaving }"><b>{{ now ? number(now.time) : 0 }} ns</b><span>{{ measured.replace('{count}', number(now?.count ?? 0)) }}</span></p>
		</div>
		<div class="drum" role="img" :aria-label="label">
			<div ref="axis" class="axis" :style="{ transform: `rotateX(${turn}deg)` }">
				<div v-for="(route, index) in ROUTES" :key="route" class="face" :style="{ '--at': `${-index * SLICE}deg` }">
					<span :class="{ won: won && ASKS[at]!.route === route }"><template v-if="won && ASKS[at]!.route === route">{{ ASKS[at]!.text }}<b v-if="ASKS[at]!.value">{{ ASKS[at]!.value }}</b></template><template v-else>{{ route }}</template></span>
					<em v-if="times[route] && !(won && ASKS[at]!.route === route)">{{ number(times[route]) }} ns</em>
				</div>
			</div>
		</div>
	</div>
</template>

<style scoped>
.wheel {
	display: grid;
	grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
	align-items: center;
	gap: 24px;
	container-type: inline-size;
	font-family: var(--vp-font-family-mono);
	font-weight: 500;
}

.path {
	margin: 0;
	font-size: 6.1cqw;
	line-height: 1.2;
	letter-spacing: -0.045em;
	white-space: nowrap;
	transition: opacity 0.16s, transform 0.16s ease-in;
}

.path.leaving {
	opacity: 0;
	transform: translateY(0.4em);
}

.path span {
	display: inline-block;
	animation: land 0.32s cubic-bezier(0.2, 1.4, 0.4, 1) both;
	animation-delay: calc(var(--k) * 14ms);
}

.path .value { color: var(--sky-value); }

@keyframes land {
	from { opacity: 0; transform: translateY(-0.9em) rotate(-14deg); }
}

.time {
	margin: 18px 0 0;
	opacity: 0;
	transition: opacity 0.12s;
}

.time.shown { opacity: 1; }

.time b {
	display: block;
	font: 500 clamp(2rem, 4cqw, 3.25rem)/1.1 var(--display);
	letter-spacing: -0.04em;
	font-variant-numeric: tabular-nums;
	color: var(--sky-value);
}

.time span {
	font: 500 0.875rem/1.5 var(--vp-font-family-base);
	color: var(--sky-soft);
}

.drum {
	--tall: clamp(300px, 44vh, 480px);
	position: relative;
	height: var(--tall);
	overflow: hidden;
	perspective: 900px;
	-webkit-mask: linear-gradient(transparent, #000 26% 74%, transparent);
	mask: linear-gradient(transparent, #000 26% 74%, transparent);
}

/* The wheel stands behind the screen, so that the face in front keeps its size. */
.axis {
	position: absolute;
	inset: 50% 0 auto;
	translate: 0 0 calc(var(--tall) * -0.43);
	transform-style: preserve-3d;
	will-change: transform;
}

.face {
	position: absolute;
	left: 14px;
	display: flex;
	align-items: center;
	gap: 0.5em;
	height: 1.5em;
	margin-top: -0.75em;
	font-size: clamp(1.375rem, 3.5cqw, 2.875rem);
	font-weight: 600;
	line-height: 1.5;
	letter-spacing: -0.045em;
	white-space: nowrap;
	color: var(--sky-gone);
	backface-visibility: hidden;
	transform: rotateX(var(--at)) translateZ(calc(var(--tall) * 0.43));
}

.face span {
	padding: 0 0.4em;
	border-radius: 0.75em;
}

.face .won {
	background: var(--sky-ink);
	color: var(--sky);
	animation: pop 0.3s cubic-bezier(0.2, 1.7, 0.4, 1);
}

.face .won b {
	padding: 0 0.18em;
	border-radius: 0.2em;
	background: var(--sky-value);
	font-weight: inherit;
}

@keyframes pop {
	from { scale: 0.88; }
}

em {
	font-size: 0.5em;
	font-style: normal;
	letter-spacing: -0.02em;
}

@media (max-width: 800px) {
	.wheel { grid-template-columns: minmax(0, 1fr); }
	.path { font-size: 11.5cqw; }
	.drum { --tall: 270px; }
}

@media (prefers-reduced-motion: reduce) {
	.path span,
	.face .won { animation: none; }
}
</style>
