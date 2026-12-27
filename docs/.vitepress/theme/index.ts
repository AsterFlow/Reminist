import TwoslashFloatingVue from '@shikijs/vitepress-twoslash/client'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import Layout from './Layout.vue'
import Playground from './Playground.vue'
import Results from './Results.vue'
import Story from './Story.vue'
import '@shikijs/vitepress-twoslash/style.css'
import './style.css'

export default {
	extends: DefaultTheme,
	Layout,
	enhanceApp({ app }) {
		app.use(TwoslashFloatingVue)
		app.component('Playground', Playground)
		app.component('Results', Results)
		app.component('Story', Story)
	},
} satisfies Theme
