<script setup lang="ts">
import { useData } from 'vitepress'
import { computed, ref } from 'vue'
import Bars from './Bars.vue'
import type { Case } from './numbers'
import Switch from './Switch.vue'

const { lang } = useData()
const runtime = ref(0)
const portuguese = computed(() => lang.value === 'pt-BR')
const cases = computed<[Case, string, string][]>(() => portuguese.value ? [
	['mixed', 'Uso misto', 'rotas de todos os tipos, como em um servidor'],
	['static', 'Rota fixa', '/users/me'],
	['one', 'Um valor', '/users/:id'],
	['many', 'Vários valores', '/orders/:order/items/:item'],
	['rest', 'Resto do caminho', '/docs/*'],
	['miss', 'Sem rota', 'um caminho que nenhuma rota responde'],
] : [
	['mixed', 'Mixed use', 'routes of every kind, as in a server'],
	['static', 'Fixed route', '/users/me'],
	['one', 'One value', '/users/:id'],
	['many', 'Several values', '/orders/:order/items/:item'],
	['rest', 'Rest of the path', '/docs/*'],
	['miss', 'No route', 'a path that no route answers'],
])
</script>

<template>
	<div class="results">
		<Switch v-model="runtime" :label="portuguese ? 'Onde o código roda' : 'Where the code runs'" />
		<section v-for="[key, name, example] in cases" :key="key">
			<p><b>{{ name }}</b> {{ example }}</p>
			<Bars :runtime="runtime" :test="key" />
		</section>
	</div>
</template>

<style scoped>
.results {
	display: grid;
	gap: 28px;
	margin: 24px 0;
}

p {
	margin: 0 0 10px;
	color: var(--net-soft);
}

b {
	margin-right: 6px;
	color: var(--net-text);
}
</style>
