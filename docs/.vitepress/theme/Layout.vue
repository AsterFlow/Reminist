<script setup lang="ts">
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import HomePage from './HomePage.vue'

const { frontmatter } = useData()
</script>

<template>
	<DefaultTheme.Layout>
		<template #home-hero-before><HomePage v-if="frontmatter.home" v-bind="frontmatter.home" /></template>
	</DefaultTheme.Layout>
</template>
