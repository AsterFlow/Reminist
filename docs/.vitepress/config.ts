import { fileURLToPath } from 'node:url'
import { transformerTwoslash } from '@shikijs/vitepress-twoslash'
import { defineConfig, type DefaultTheme } from 'vitepress'
import llms from 'vitepress-plugin-llms'
import { cleanMarkdown } from './agents'
import { english, portuguese, searchPortuguese, type Labels } from './labels'

const built = (file: string) => fileURLToPath(new URL(`../../dist/${file}`, import.meta.url))
const repository = 'https://github.com/AsterFlow/Reminist'

function sidebar(labels: Labels, root: string): DefaultTheme.SidebarItem[] {
	return labels.groups.map(({ text, pages }) => ({
		text,
		items: pages.map(([name, link]) => ({ text: name, link: root + link })),
	}))
}

function theme(labels: Labels, root: string): DefaultTheme.Config {
	return {
		nav: labels.nav.map(([text, link]) => ({ text, link: root + link })),
		sidebar: sidebar(labels, root),
		editLink: { pattern: `${repository}/edit/main/docs/:path`, text: labels.edit },
		...labels.theme,
	}
}

export default defineConfig({
	title: 'Reminist',
	base: '/Reminist/',
	cleanUrls: true,
	/** Light until the reader picks another theme with the button. */
	appearance: { initialValue: 'light' },
	head: [['link', { rel: 'icon', href: '/Reminist/icon.svg', type: 'image/svg+xml' }]],
	markdown: {
		/** Marks the answers yes and no, and the row of Reminist, so that the style can draw them. */
		config: (markdown) => markdown.core.ruler.push('answers', ({ tokens }) => {
			tokens.forEach((token, index) => {
				if (token.type !== 'td_open') return
				const text = tokens[index + 1]?.content
				if (text === 'sim' || text === 'yes') token.attrJoin('class', 'yes')
				if (text === 'não' || text === 'no') token.attrJoin('class', 'no')
				if (text === 'Reminist' && tokens[index - 1]?.type === 'tr_open') tokens[index - 1]?.attrJoin('class', 'ours')
			})
		}),
		/** Every TypeScript example is compiled, and its types show when a name is pointed at. */
		codeTransformers: [transformerTwoslash({
			explicitTrigger: false,
			langs: ['ts', 'js'],
			jsdoc: false,
			twoslashOptions: {
				compilerOptions: {
					strict: true,
					allowJs: true,
					lib: ['lib.esnext.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
					types: [],
					paths: { 'reminist': [built('types/index.d.ts')], 'reminist/trace': [built('types/trace.d.ts')] },
				},
			},
		})],
	},
	buildEnd: ({ outDir }) => cleanMarkdown(outDir),
	vite: {
		/** The English pages as Markdown for AI agents: `llms.txt`, `llms-full.txt` and one `.md` for each page. */
		plugins: [llms({
			domain: 'https://asterflow.github.io',
			ignoreFiles: ['index.md', 'playground.md', 'pt-BR/**'],
			sidebar: sidebar(english, '/'),
			title: 'Reminist',
			description: english.description,
			details: 'These pages describe version 2. Create a router with `new Reminist({ keys })`, register routes with `add` and search with `find`, or with `match` when another library, such as url-ast, reads the values. Keep the value that `add` returns: it carries the types of the routes. Most tasks need only two pages: guide/routes and guide/server.',
		})],
		resolve: {
			alias: { 'reminist/trace': built('mjs/trace.js'), 'reminist': built('mjs/index.js') },
		},
	},
	themeConfig: {
		search: { provider: 'local', options: { locales: { 'pt-BR': searchPortuguese } } },
		socialLinks: [{ icon: 'github', link: repository }],
	},
	locales: {
		root: { label: 'English', lang: 'en-US', description: english.description, themeConfig: theme(english, '/') },
		'pt-BR': { label: 'Português (Brasil)', lang: 'pt-BR', description: portuguese.description, themeConfig: theme(portuguese, '/pt-BR/') },
	},
})
