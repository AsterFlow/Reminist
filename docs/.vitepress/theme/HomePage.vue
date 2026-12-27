<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, ref } from 'vue'
import Bars from './Bars.vue'
import { ranking } from './numbers'
import Switch from './Switch.vue'
import Wheel from './Wheel.vue'

defineProps<{ title: string, start: { text: string, link: string }, play: { text: string, link: string }, copy: string, copied: string, label: string, measured: string, runtime: string, faster: string, measure: string, fair: string, more: { text: string, link: string } }>()

const { lang } = useData()
const COMMAND = 'npm install reminist'
const copied = ref(false)
const runtime = ref(0)
const times = computed(() => {
	const rows = ranking(runtime.value, 'mixed', false)
	return (rows.find(({ id }) => id === 'hono')!.time / rows.find(({ id }) => id === 'reminist')!.time).toLocaleString(lang.value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
})

async function copy() {
	await navigator.clipboard.writeText(COMMAND)
	copied.value = true
	setTimeout(() => { copied.value = false }, 1600)
}
</script>

<template>
	<section class="sky">
		<div class="hero">
			<div class="top">
				<h1>{{ title }}</h1>
				<div>
					<div class="actions">
						<a class="main" :href="withBase(start.link)">{{ start.text }}</a>
						<a :href="withBase(play.link)">{{ play.text }}</a>
					</div>
					<button type="button" class="install" @click="copy"><code>{{ COMMAND }}</code><span aria-live="polite">{{ copied ? $props.copied : $props.copy }}</span></button>
				</div>
			</div>
			<Wheel :label="label" :measured="measured" />
			<section class="race" aria-labelledby="race-title">
				<div>
					<h2 id="race-title"><b>{{ times }}x</b> {{ faster }}</h2>
					<Switch v-model="runtime" :label="$props.runtime" />
				</div>
				<div>
					<Bars class="bars" :runtime="runtime" test="mixed" :past="false" />
					<p>{{ measure }} <a :href="withBase(more.link)">{{ more.text }}</a></p>
					<p>{{ fair }}</p>
				</div>
			</section>
		</div>
	</section>
</template>

<style scoped>
/* The first screen has its own colours, and gives them to the parts that it shares with the other pages. */
.sky {
	--net-text: var(--sky-ink);
	--net-soft: var(--sky-soft);
	--net-line: var(--sky-line);
	--net-edge: var(--sky-bar);
	--net-signal: var(--sky-ink);
	--net-ink: var(--sky-ink);
	--net-on: var(--sky);
	--net-halo: transparent;
	background: var(--sky);
	color: var(--sky-ink);
}

.hero {
	display: grid;
	grid-template-rows: auto 1fr auto;
	gap: clamp(18px, 3.4vh, 36px);
	max-width: 1248px;
	min-height: calc(100vh - var(--vp-nav-height));
	margin: 0 auto;
	padding: clamp(14px, 3vh, 32px) 24px 22px;
}

.top {
	display: flex;
	align-items: end;
	justify-content: space-between;
	gap: 24px 48px;
}

h1 {
	max-width: 15em;
	font: 500 clamp(1.875rem, 1.2rem + 1.7vw, 2.875rem)/1.08 var(--display);
	letter-spacing: -0.035em;
	text-wrap: balance;
}

.actions {
	display: flex;
	flex-wrap: wrap;
	gap: 10px;
}

.actions a {
	display: grid;
	place-items: center;
	min-height: 42px;
	padding: 0 20px;
	border: 1.5px solid var(--sky-ink);
	border-radius: 99px;
	font-size: 0.9375rem;
	font-weight: 600;
	white-space: nowrap;
	transition: background-color 0.2s, color 0.2s;
}

.actions .main,
.actions a:hover {
	background: var(--sky-ink);
	color: var(--sky);
}

.actions .main:hover {
	background: transparent;
	color: var(--sky-ink);
}

.install {
	display: flex;
	gap: 14px;
	margin-top: 6px;
	padding: 6px 2px;
	font-size: 0.875rem;
}

.install code {
	font: 500 0.875rem var(--vp-font-family-mono);
}

.install span {
	text-decoration: underline;
	text-underline-offset: 3px;
}

.race {
	display: grid;
	grid-template-columns: 220px minmax(0, 1fr);
	gap: 16px 48px;
	padding-top: 18px;
	border-top: 1.5px solid var(--sky-ink);
}

h2 {
	margin-bottom: 12px;
	font: 500 0.9375rem/1.4 var(--vp-font-family-base);
}

h2 b {
	display: block;
	font: 500 2.875rem/1 var(--display);
	letter-spacing: -0.045em;
}

.race :deep([aria-pressed='true']) {
	background: var(--sky-ink);
	color: var(--sky);
}

.bars {
	display: block;
	columns: 2;
	column-gap: 48px;
}

.bars :deep(> div) {
	break-inside: avoid;
	padding-bottom: 2px;
}

.race p {
	margin: 6px 0 0;
	font-size: 0.8125rem;
	line-height: 1.45;
	color: var(--sky-soft);
}

.race a {
	color: var(--sky-ink);
	text-decoration: underline;
	text-underline-offset: 3px;
}

@media (max-width: 800px) {
	.top { flex-direction: column; align-items: start; }
	.race { grid-template-columns: minmax(0, 1fr); }
	.bars { columns: 1; }
	.hero { min-height: 0; gap: 26px; }
}
</style>
