// The numbers of the site: `node src/site.mjs` measures every router in Node and in Bun and writes docs/data/numbers.json.
// Each router runs alone in new processes, checks its answers first and searches a new string on every call.
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const routes = ['/', '/login', '/logout', '/health', '/users', '/users/me', '/users/:id', '/users/:id/posts', '/users/:id/posts/:post',
	'/users/:id/settings/notifications', '/posts', '/posts/recent', '/posts/:post', '/posts/:post/comments', '/posts/:post/comments/:comment',
	'/orgs/:org', '/orgs/:org/members', '/orgs/:org/teams/:team/repos/:repo', '/products', '/products/:sku', '/products/:sku/reviews', '/orders',
	'/orders/:order', '/orders/:order/items/:item', '/search', '/admin/dashboard', '/admin/reports/sales/monthly/summary',
	'/api/v1/status', '/static/*', '/docs/*']
const words = ['blue', 'north', 'mint', 'delta', 'river', 'maple']

const open = {
	'reminist': async () => { const { Reminist } = await import('../../dist/mjs/index.js'); const r = new Reminist({ keys: ['GET'] }); for (const p of routes) r.add('GET', p, p); return (x) => { const f = r.find('GET', x); return { store: f.node?.store, params: f.params } } },
	// Only the route: it does not read the values, and every other line does.
	'reminist match': async () => { const { Reminist } = await import('../../dist/mjs/index.js'); const r = new Reminist({ keys: ['GET'] }); for (const p of routes) r.add('GET', p, p); return (x) => { const f = r.match('GET', x); return { store: f?.store, params: undefined } } },
	'reminist 2.0': async () => { const { Reminist } = await import('reminist-v2'); const r = new Reminist({ keys: ['GET'] }); for (const p of routes) r.add('GET', p, p); return (x) => { const f = r.find('GET', x); return { store: f.node?.store, params: f.params } } },
	'memoirist': async () => { const { Memoirist } = await import('memoirist'); const r = new Memoirist(); for (const p of routes) r.add('GET', p, p); return (x) => { const f = r.find('GET', x); return { store: f?.store, params: f?.params } } },
	'rou3': async () => { const { createRouter, addRoute, findRoute } = await import('rou3'); const r = createRouter(); for (const p of routes) addRoute(r, 'GET', p.replace(/\*$/, '**:rest'), p); return (x) => { const f = findRoute(r, 'GET', x); return { store: f?.data, params: f?.params } } },
	'radix-way': async () => { const { RadixTree } = await import('radix-way'); const r = new RadixTree(); for (const p of routes) r.insert('GET', p, p); return (x) => { const f = r.match('GET', x); if (f === null) return { store: undefined, params: undefined }; if (f.length === 1) return { store: f[0], params: {} }; const [[store], places, values] = f, params = {}; for (const name in places) params[name] = values[places[name]]; return { store, params } } },
	'find-my-way': async () => { const { default: create } = await import('find-my-way'); const r = create({ maxParamLength: 5000 }); for (const p of routes) r.on('GET', p, () => {}, p); return (x) => { const f = r.find('GET', x); return { store: f?.store, params: f?.params } } },
	// The default router of Hono. It answers with every route that matches, in the order of registration: the first one is the answer.
	'hono': async () => { const [{ SmartRouter }, { RegExpRouter }, { TrieRouter }] = await Promise.all([import('hono/router/smart-router'), import('hono/router/reg-exp-router'), import('hono/router/trie-router')]); const r = new SmartRouter({ routers: [new RegExpRouter(), new TrieRouter()] }); for (const p of routes) r.add('GET', p, p); return (x) => { const [found, values] = r.match('GET', x); if (found.length === 0) return { store: undefined, params: undefined }; const [store, places] = found[0]; if (values === undefined) return { store, params: places }; const params = {}; for (const name in places) params[name] = values[places[name]]; return { store, params } } },
	'trouter': async () => { const { Trouter } = await import('trouter'); const r = new Trouter(); for (const p of routes) r.add('GET', p, p); return (x) => { const f = r.find('GET', x); return { store: f.handlers[0], params: f.params } } },
	'medley': async () => { const { default: Router } = await import('@medley/router'); const r = new Router(); for (const p of routes) r.register(p).GET = p; return (x) => { const f = r.find(x); return { store: f?.store.GET, params: f?.params } } },
}
const versions = async () => Object.fromEntries(await Promise.all(['memoirist', 'rou3', 'radix-way', 'find-my-way', 'hono', 'trouter', '@medley/router'].map(async (name) => [name, JSON.parse((await import('node:fs')).readFileSync(new URL(`../node_modules/${name}/package.json`, import.meta.url), 'utf8')).version])))

/** The paths of each case with the route that must answer. */
function cases() {
	let seed = 7
	const next = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * n) }
	const value = () => next(2) ? String(next(90000) + 10000) : words[next(words.length)] + next(90000)
	const fill = (route) => route.replace(/:\w+/g, value).replace('*', () => `css/${value()}.css`)
	const from = (list) => Array.from({ length: 1024 }, () => { const route = list[next(list.length)]; return [fill(route), route] })
	const count = (route) => route.split(':').length - 1
	const plain = routes.filter((r) => !/[:*]/.test(r)), one = routes.filter((r) => count(r) === 1), many = routes.filter((r) => count(r) > 1), rest = routes.filter((r) => r.endsWith('*'))
	const miss = Array.from({ length: 1024 }, () => [['/', '/users/1/', '/orgs/a/teams/', '/admin/'][next(4)] + 'nothing-' + value() + '/x', undefined])
	const parts = [from(plain), from(one), from(many), from(rest), miss]
	return { mixed: Array.from({ length: 1024 }, (_, i) => parts[[0, 0, 0, 1, 1, 1, 2, 2, 3, 4][i % 10]][i]), static: parts[0], one: parts[1], many: parts[2], rest: parts[3], miss }
}

async function measure(name) {
	const find = await open[name]()
	const jobs = Object.entries(cases()).map(([key, list]) => {
		for (const [path, route] of list) if ((find(path).store ?? undefined) !== route) throw new Error(`${name}: ${path} gave ${find(path).store}, not ${route}`)
		const ends = [0]
		for (const [path] of list) ends.push(ends.at(-1) + path.length)
		return { key, bytes: Buffer.from(list.map(([path]) => path).join(''), 'latin1'), ends: Uint32Array.from(ends), all: [], base: [] }
	})
	const N = 12288
	let sink
	const search = ({ bytes, ends }) => { for (let i = 0; i < N; i++) { const k = i & 1023; sink = find(bytes.latin1Slice(ends[k], ends[k + 1])) } }
	const nothing = ({ bytes, ends }) => { for (let i = 0; i < N; i++) { const k = i & 1023; sink = bytes.latin1Slice(ends[k], ends[k + 1]) } }
	const time = (run, job) => { const from = performance.now(); run(job); return (performance.now() - from) * 1e6 / N }
	for (let round = 0; round < 60; round++) for (const job of jobs) { const all = time(search, job), base = time(nothing, job); if (round > 19) { job.all.push(all); job.base.push(base) } }
	console.log(JSON.stringify(Object.fromEntries(jobs.map(({ key, all, base }) => [key, middle(all) - middle(base)]))))
	return sink
}
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]

if (process.argv[2]) await measure(process.argv[2])
else {
	const PASSES = 9, file = fileURLToPath(import.meta.url)
	const runtimes = []
	for (const runtime of ['bun', 'node']) {
		const found = {}
		for (let pass = 0; pass < PASSES; pass++) for (const name of Object.keys(open)) {
			const { status, stdout, stderr } = spawnSync(runtime, [file, name], { encoding: 'utf8' })
			if (status !== 0) throw new Error(stderr)
			for (const [key, ns] of Object.entries(JSON.parse(stdout))) ((found[key] ??= {})[name] ??= []).push(ns)
		}
		const version = spawnSync(runtime, ['--version'], { encoding: 'utf8' }).stdout.trim().replace('v', '')
		runtimes.push({ runtime: runtime === 'bun' ? 'Bun' : 'Node', version, cases: Object.fromEntries(Object.entries(found).map(([key, times]) => [key, Object.fromEntries(Object.entries(times).map(([name, list]) => [name, Math.round(middle(list))]))])) })
	}
	const { cpus } = await import('node:os')
	writeFileSync(new URL('../../docs/data/numbers.json', import.meta.url), JSON.stringify({ date: new Date().toISOString().slice(0, 10), cpu: cpus()[0].model, routes: routes.length, passes: PASSES, versions: await versions(), runtimes }, null, '\t') + '\n')
}
