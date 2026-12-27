<script setup lang="ts">
import { computed } from 'vue'
import { ranking, type Case } from './numbers'

/** Without `past`, the older version of Reminist stays out. */
const { runtime, test, past = true } = defineProps<{ runtime: number, test: Case, past?: boolean }>()
const rows = computed(() => ranking(runtime, test, past))
const slowest = computed(() => rows.value.at(-1)!.time)
</script>

<template>
	<dl>
		<div v-for="{ id, name, time } in rows" :key="id" :class="{ own: id === 'reminist', light: id === 'reminist match' }">
			<dt>{{ name }}</dt>
			<dd><i :style="{ width: `${time / slowest * 100}%` }" /><span>{{ time }} ns</span></dd>
		</div>
	</dl>
</template>

<style scoped>
dl {
	display: grid;
	gap: 3px;
	margin: 0;
}

div {
	display: grid;
	grid-template-columns: 9rem minmax(0, 1fr);
	align-items: center;
	gap: 12px;
	font-size: 0.875rem;
	line-height: 1.45;
	color: var(--net-soft);
}

dt {
	font-weight: 500;
	white-space: nowrap;
}

dd {
	display: grid;
	grid-template-columns: minmax(0, 1fr) 4.25rem;
	align-items: center;
	gap: 10px;
	margin: 0;
}

i {
	height: 8px;
	border-radius: 0 4px 4px 0;
	background: var(--net-edge);
	transition: width 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

span {
	font: 500 0.8125rem var(--vp-font-family-mono);
	text-align: right;
	font-variant-numeric: tabular-nums;
}

.own {
	color: var(--net-text);
}

.own dt,
.own span {
	font-weight: 700;
}

.own i {
	background: var(--net-signal);
}

/* It does less work than the others, so its bar is not full. */
.light {
	color: var(--net-text);
}

.light i {
	border: 1.5px solid var(--net-signal);
	background: var(--net-halo);
}

@media (prefers-reduced-motion: reduce) {
	i { transition: none; }
}
</style>
