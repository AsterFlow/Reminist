import { expect, test } from 'bun:test'
import { Reminist } from '../src'
import { traceFind } from '../src/trace'

interface Match { route: string, params: Record<string, string>, rank: number[] }

const REST_SEGMENT = /^\*$|^\[\.\.\..+\]$|^\[\[\.\.\..+\]\]$/

/**
 * Matches one route against one path by reading both segment by segment, with no tree.
 * `rank` orders competing routes: at the first segment that differs, the route that has already
 * ended wins, then the static segment, then the parameter.
 */
function matchRoute(route: string, segments: string[]): Match | null {
  const template = route === '/' ? [] : route.slice(1).split('/')
  const params: Record<string, string> = {}
  const rank: number[] = []

  for (const [index, part] of template.entries()) {
    if (REST_SEGMENT.test(part)) {
      const rest = segments.slice(index)
      if (rest.length === 0 && !part.startsWith('[[')) return null
      params[part === '*' ? '*' : part.replace(/[[\].]/g, '')] = rest.join('/')
      return { route, params, rank: [...rank, 1] }
    }

    const segment = segments[index] ?? (part.startsWith('[[') ? '' : undefined)
    if (segment === undefined) return null

    if (part.startsWith(':') || part.startsWith('[[')) {
      params[part.replace(/[:[\]]/g, '')] = segment
      rank.push(1)
    } else if (part === segment) rank.push(0)
    else return null
  }

  return template.length >= segments.length ? { route, params, rank } : null
}

function compareRanks(a: Match, b: Match): number {
  for (let i = 0; i < Math.max(a.rank.length, b.rank.length); i++) {
    const difference = (a.rank[i] ?? -1) - (b.rank[i] ?? -1)
    if (difference !== 0) return difference
  }
  return 0
}

test('find and traceFind agree with a tree-free matcher on random routes and paths', () => {
  // Deterministic LCG so a failure is reproducible.
  let seed = 0x2545f491
  const random = (max: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return (seed >>> 8) % max
  }
  const words = ['a', 'b', 'c']
  let matches   = 0
  let conflicts = 0
  let returns   = 0

  for (let round = 0; round < 500; round++) {
    const router = new Reminist({ keys: ['GET'] })

    for (let r = 0; r < 8; r++) {
      const parts: string[] = []
      const size = random(5)
      for (let depth = 0; depth < size; depth++) {
        const roll = random(10)
        if (roll < 5) parts.push(words[random(words.length)]!)
        else if (roll < 8) parts.push(`:p${depth % 3}`)
        else {
          parts.push(['[...rest]', '[[...rest]]', '*', '[[last]]'][random(4)]!)
          break
        }
      }

      const route = `/${parts.join('/')}`
      try { router.add('GET', route, route) } catch { conflicts++ }
    }

    const routes = router.getRoutes('GET')

    for (let q = 0; q < 40; q++) {
      const segments = Array.from({ length: random(6) }, () => words[random(words.length)]!)
      const path     = `/${segments.join('/')}`
      const expected = routes
        .map(route => matchRoute(route, segments))
        .filter(match => match !== null)
        .sort(compareRanks)[0]

      const { node, params } = router.find('GET', path)
      const steps = traceFind(router, 'GET', path)
      const last  = steps.at(-1)!

      expect((node?.store ?? null) as string | null).toBe(expected?.route ?? null)
      expect({ ...params }).toEqual(expected?.params ?? {})
      expect(last.kind).toBe(expected ? 'endpoint' : 'fail')
      if (expected) expect({ ...last.params }).toEqual(expected.params)
      expect(steps.filter(step => step.kind === 'fail').length).toBe(expected ? 0 : 1)

      if (expected) matches++
      if (steps.some(step => step.kind === 'backtrack')) returns++
    }
  }

  expect(matches).toBeGreaterThan(1000)
  expect(conflicts).toBeGreaterThan(100)
  expect(returns).toBeGreaterThan(100)
})
