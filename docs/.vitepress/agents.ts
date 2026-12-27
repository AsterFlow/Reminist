import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import numbers from '../data/numbers.json'

const site = 'https://asterflow.github.io/Reminist'

const names: Record<string, string> = { mixed: 'Mixed use', static: 'Fixed route', one: 'One value', many: 'Several values', rest: 'Rest of the path', miss: 'No route' }

/** What the charts of the performance page show, as a table: they are drawn in the browser. */
function results(): string {
	const rows = numbers.runtimes.flatMap(({ runtime, cases }) => Object.entries(cases).map(([key, times]) =>
		`| ${names[key]} | ${runtime} | ${Object.entries(times).sort(([, a], [, b]) => a - b).map(([name, time]) => `${name === 'reminist' ? 'reminist find' : name} ${time}`).join(', ')} |`))
	return ['| Search | Runtime | ns per search, fastest first |', '| --- | --- | --- |', ...rows].join('\n')
}

/** Turns what only VitePress understands into plain Markdown, in the files that AI agents read. */
export function cleanMarkdown(folder: string): void {
	const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) => /\.md$|^llms.*\.txt$/.test(file))
	const pages = new Set(files.filter((file) => file.endsWith('.md')).map((file) => `/${file.slice(0, -3)}`))
	for (const file of files) {
		const path = join(folder, file)
		writeFileSync(path, readFileSync(path, 'utf8')
			.replace(/^(#{1,6} .*?) *\{#[^}]*\}$/gm, '$1')
			.replace(/^::: ?warning (.+)$/gm, '**$1.**\n')
			.replace(/^::: ?(code-group)?\n\n?/gm, '')
			.replace(/\]\((\/[\w/-]*)(#[\w-]+)?\)/g, (_, page: string, anchor = '') => `](${site}${page}${pages.has(page) ? '.md' : ''}${anchor})`)
			.replace('<Results />', '')
			.replace(/^## Where another router is faster$/m, (title) => `\n${results()}\n\n${title}`))
	}
	if (!readFileSync(join(folder, 'project/performance.md'), 'utf8').includes('| Mixed use |')) throw new Error('The performance page for agents has no results.')
}
