import numbers from '../../data/numbers.json'

export type Case = 'mixed' | 'static' | 'one' | 'many' | 'rest' | 'miss'

const NAMES: Record<string, string> = {
	'reminist': 'Reminist find',
	'reminist match': 'Reminist match *',
	'reminist 2.0': 'Reminist 2.0',
	'memoirist': 'Memoirist',
	'rou3': 'Rou3',
	'radix-way': 'Radix-Way',
	'find-my-way': 'find-my-way',
	'hono': 'Hono',
	'trouter': 'Trouter',
	'medley': '@medley/router',
}

export const RUNTIMES = numbers.runtimes.map(({ runtime }) => runtime)

/** The routers of a case, fastest first. */
export function ranking(runtime: number, key: Case, past = true): { id: string, name: string, time: number }[] {
	return Object.entries(numbers.runtimes[runtime]!.cases[key])
		.filter(([id]) => past || id !== 'reminist 2.0')
		.map(([id, time]) => ({ id, name: NAMES[id] ?? id, time }))
		.sort((a, b) => a.time - b.time)
}
