<script setup lang="ts">
import { RUNTIMES } from './numbers'

defineProps<{ label: string }>()
const picked = defineModel<number>({ required: true })
</script>

<template>
	<div role="group" :aria-label="label">
		<button v-for="(runtime, index) in RUNTIMES" :key="runtime" type="button" :aria-pressed="picked === index" @click="picked = index">{{ runtime }}</button>
	</div>
</template>

<style scoped>
div {
	display: flex;
	gap: 6px;
}

button {
	min-height: 32px;
	padding: 2px 14px;
	border: 1px solid var(--net-line);
	border-radius: 999px;
	font-size: 0.8125rem;
	font-weight: 600;
	color: var(--net-soft);
}

button:hover {
	color: var(--net-text);
}

button[aria-pressed='true'] {
	border-color: var(--net-signal);
	background: var(--net-halo);
	color: var(--net-text);
}
</style>
