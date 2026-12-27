<script setup lang="ts">
import { useData } from 'vitepress'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { STORY, run } from './clock'
import { LINES, MOMENTS, paint, type Colours } from './scene'
import { english, portuguese } from './texts'

const { lang, isDark } = useData()
const texts = computed(() => lang.value === 'pt-BR' ? portuguese : english)
const number = (value: number) => value.toLocaleString(lang.value, { maximumFractionDigits: 0 })

const track = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const counter = ref<HTMLElement>()
const at = ref(0)
const speed = ref(0)
const total = ref(0)
const moment = computed(() => MOMENTS.findLastIndex((when) => at.value >= when))
/** The searches run only while the last moment and the counter are on the screen. */
const seen = ref(false)
const counting = computed(() => seen.value && moment.value === MOMENTS.length - 1)
const line = computed(() => LINES.findLastIndex((when) => at.value >= when))

let asked = 0
let stop = () => {}

onMounted(async () => {
	await document.fonts.ready
	if (!canvas.value || !track.value) return
	const pen = canvas.value.getContext('2d')!
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
	const meter = run((now, all) => { speed.value = now; total.value = all })
	let colours: Colours
	let width = 0
	let height = 0
	let family = ''
	let place = -1

	const draw = () => {
		if (width) paint(pen, width, height, place, colours, family)
	}
	const dress = () => {
		const style = getComputedStyle(canvas.value!)
		const read = (name: string) => style.getPropertyValue(name).trim()
		colours = { cell: read('--net-cell'), edge: read('--net-edge'), text: read('--net-text'), signal: read('--net-signal'), on: read('--net-on'), value: read('--tint-0'), wrong: read('--net-wrong'), ground: read('--net-ground') }
		family = style.fontFamily
		draw()
	}
	const fit = () => {
		const dense = Math.min(2, devicePixelRatio)
		width = canvas.value!.clientWidth
		height = canvas.value!.clientHeight
		canvas.value!.width = width * dense
		canvas.value!.height = height * dense
		pen.setTransform(dense, 0, 0, dense, 0, 0)
		draw()
	}
	/** The scene follows the scroll softly, instead of a jump for each turn of the wheel. */
	const follow = () => {
		const { top, height: long } = track.value!.getBoundingClientRect()
		const goal = Math.max(0, Math.min(1, -top / (long - innerHeight)))
		const next = place < 0 || calm || Math.abs(goal - place) < 0.0004 ? goal : place + (goal - place) * 0.14
		if (next !== place) { place = next; at.value = next; draw() }
		asked = requestAnimationFrame(follow)
	}

	dress()
	const size = new ResizeObserver(fit)
	size.observe(canvas.value)
	const sight = new IntersectionObserver(([entry]) => {
		cancelAnimationFrame(asked)
		if (entry?.isIntersecting) follow()
	})
	sight.observe(track.value)
	const near = new IntersectionObserver(([entry]) => { seen.value = entry?.isIntersecting ?? false }, { threshold: 0.5, rootMargin: '-64px 0px 0px' })
	near.observe(counter.value!)
	const uncount = watch(counting, (on) => { if (on) meter.start(); else meter.stop() }, { immediate: true })
	const unwatch = watch(isDark, dress, { flush: 'post' })
	stop = () => { cancelAnimationFrame(asked); meter.stop(); size.disconnect(); sight.disconnect(); near.disconnect(); unwatch(); uncount() }
})
onBeforeUnmount(() => stop())
</script>

<template>
	<section ref="track" class="track">
		<div class="screen">
			<Transition name="say" mode="out-in"><h2 :key="moment">{{ texts.story[Math.max(0, moment)] }}</h2></Transition>
			<pre><code><span v-for="(route, index) in STORY" :key="route" :class="{ in: line >= index, now: line === index }">router.add('GET', <i>'{{ route }}'</i>)</span><span class="ask" :class="{ in: line >= 4, now: line >= 4 }">router.find('GET', <i>'/users/me/posts'</i>)</span><span :class="{ in: line >= 5, now: line >= 5 }">→ /users/:id/posts</span><span :class="{ in: line >= 6, now: line >= 6 }">→ { id: <i>'me'</i> }</span></code></pre>
			<canvas ref="canvas" role="img" :aria-label="texts.scene" />
			<dl ref="counter" class="speed" :class="{ in: speed && counting }">
				<div><dt>{{ texts.perSecond }}</dt><dd>{{ number(speed) }}</dd><dd class="total">{{ texts.total(number(total)) }}</dd></div>
				<div><dt>{{ texts.average }}</dt><dd>{{ number(speed ? 1e9 / speed : 0) }} ns</dd></div>
			</dl>
		</div>
	</section>
</template>

<style scoped>
.track {
	height: 560vh;
	background: var(--net-ground);
	color: var(--net-text);
}

.screen {
	position: sticky;
	top: var(--vp-nav-height);
	height: calc(100vh - var(--vp-nav-height));
	overflow: hidden;
}

canvas {
	position: absolute;
	inset: 0;
	width: 100%;
	height: 100%;
	font-family: var(--vp-font-family-mono);
}

h2 {
	position: absolute;
	left: 5vw;
	top: 7vh;
	max-width: 90vw;
	margin: 0;
	padding: 0;
	border: 0;
	font: 500 clamp(1.875rem, 4.4vw, 4.5rem)/1.04 var(--display);
	letter-spacing: -0.04em;
}

.say-enter-active { transition: opacity 0.3s, transform 0.4s cubic-bezier(0.2, 0.9, 0.3, 1); }
.say-leave-active { transition: opacity 0.12s; }
.say-enter-from { opacity: 0; transform: translateY(0.4em); }
.say-leave-to { opacity: 0; }

pre {
	position: absolute;
	left: 5vw;
	top: 32%;
	margin: 0;
	font: 500 clamp(0.875rem, 1.8vw, 2rem)/1.85 var(--vp-font-family-mono);
	letter-spacing: -0.03em;
}

pre code { font: inherit; }

pre span {
	display: block;
	opacity: 0;
	transform: translateX(-28px);
	color: var(--net-soft);
	transition: opacity 0.35s, transform 0.45s cubic-bezier(0.2, 0.9, 0.3, 1), color 0.3s;
}

pre .in { opacity: 1; transform: none; }
pre .now { color: var(--net-text); }
pre .ask { margin-top: 0.9em; }
pre i { font-style: normal; color: var(--tint-0); }

.speed {
	position: absolute;
	left: 5vw;
	bottom: 4vh;
	display: flex;
	gap: clamp(20px, 4vw, 72px);
	max-width: 90vw;
	margin: 0;
	opacity: 0;
	transition: opacity 0.4s;
}

.speed.in { opacity: 1; }

.speed div {
	display: flex;
	flex-direction: column;
}

dt {
	order: 1;
	margin-top: 6px;
	font-size: 0.9375rem;
	font-weight: 400;
	line-height: 1.4;
}

dd {
	margin: 0;
	font: 500 clamp(1.75rem, 3.4vw, 3.5rem)/1 var(--display);
	letter-spacing: -0.04em;
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
	color: var(--tint-0);
}

.speed .total {
	max-width: 36ch;
	order: 2;
	font: 400 0.875rem/1.4 var(--vp-font-family-base);
	letter-spacing: 0;
	white-space: normal;
	color: var(--net-soft);
}

@media (max-width: 700px) {
	h2 { top: 3vh; }
	.speed { bottom: 2vh; }
	pre { top: 20%; }
}
</style>
