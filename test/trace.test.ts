import { describe, expect, test } from 'bun:test'
import { NodeType, Reminist } from '../src'
import { traceAdd, traceFind } from '../src/trace'

const routes = ['/users', '/users/[id]', '/users/[id]/posts', '/docs/[...slug]', '/files/*', '/opt/[[...rest]]']

function build() {
  const router = new Reminist({ keys: ['GET'] })
  for (const r of routes) traceAdd(router, 'GET', r)
  return router
}

describe('traceAdd / traceFind', () => {
  test('traceAdd records create/reuse and static index', () => {
    const router = new Reminist({ keys: ['GET'] })
    expect(traceAdd(router, 'GET', '/users').map(s => s.kind)).toEqual(['split', 'static-index-store'])
    expect(traceAdd(router, 'GET', '/users/[id]').map(s => s.kind)).toEqual(['split', 'create', 'create', 'endpoint'])
    expect(traceAdd(router, 'GET', '/users/[id]/posts').map(s => s.kind)).toEqual(['split', 'reuse', 'reuse', 'create', 'endpoint'])
    const conflict = traceAdd(router, 'GET', '/users/[uid]/x')
    expect(conflict.at(-1)).toMatchObject({ kind: 'conflict', depth: 2, segment: '[uid]', nodeName: '[id]', message: '[uid] conflicts with [id]' })
    expect(router.find('GET', '/users/1/x').node).toBeNull()
  })

  test('traceFind agrees with find', () => {
    const router = build()
    for (const p of ['/users', '/users/', '/users/42', '/users/42/posts', '/docs/a/b', '/files/q/z', '/opt', '/opt/1/2', '/nothing', '/users/42/x']) {
      const real  = router.find('GET', p)
      const steps = traceFind(router, 'GET', p)
      const last  = steps.at(-1)!
      expect(last.kind).toBe(real.node ? 'endpoint' : 'fail')
      if (real.node) expect(last.params).toEqual({ ...real.params })
    }
  })

  test('traceAdd only swallows conflicts', () => {
    const router = new Reminist({ keys: ['GET'] })
    expect(() => traceAdd(router, 'GET', undefined as unknown as string)).toThrow(TypeError)
  })

  test('traceFind reports a static index hit and a key without routes', () => {
    const router = build()
    expect(traceFind(router, 'GET', '/users')).toEqual([
      { kind: 'static-index-hit', depth: 0, nodeName: '/users', nodeType: NodeType.Static },
      { kind: 'endpoint', depth: 0, nodeName: '/users', nodeType: NodeType.Static, params: {} },
    ])
    expect(traceFind(router, 'POST' as 'GET', '/users').map(s => s.kind)).toEqual(['split', 'fail'])
  })

  test('messages are in English and say what was missing', () => {
    const router = build()
    expect(traceFind(router, 'GET', '/users/42/x').at(-1)!.message).toBe('no child of [id] matches x')
    expect(traceFind(router, 'GET', '/files').at(-1)!.message).toBe('files is not an endpoint')
  })

  test('the main entry point does not carry the tracing API', async () => {
    const main = await import('../src')
    expect(Object.keys(main).sort()).toEqual(['Node', 'NodeType', 'Reminist'])
    expect('traceFind' in main.Reminist.prototype).toBe(false)
  })

  test('trailing slash on static routes', () => {
    expect(build().find('GET', '/users/').node).not.toBeNull()
  })
})

describe('Reminist - Backtracking trace', () => {
  const build = () => new Reminist({ keys: ['GET'] })
    .add('GET', '/users/:id', 'user')
    .add('GET', '/users/admin/:section', 'admin-section')

  test('records the abandoned attempt and the return', () => {
    const steps = traceFind(build(), 'GET', '/users/admin')

    expect(steps.map(s => s.kind)).toEqual([
      'split', 'match-static', 'match-static', 'dead-end', 'backtrack', 'match-dynamic', 'endpoint',
    ])

    const deadEnd = steps[3]!
    expect(deadEnd.depth).toBe(2)
    expect(deadEnd.nodeName).toBe('admin')

    const backtrack = steps[4]!
    expect(backtrack.depth).toBe(1)
    expect(backtrack.nodeName).toBe('users')
    expect(backtrack.segment).toBe('admin')
    expect(backtrack.params).toEqual({})

    expect(steps[5]!.nodeName).toBe(':id')
    expect(steps.at(-1)!.params).toEqual({ id: 'admin' })
  })

  test('backtrack steps carry params already cleaned of the abandoned branch', () => {
    const router = new Reminist({ keys: ['GET'] })
      .add('GET', '/shop/:store/items/:item/reviews/:review', 'review')
      .add('GET', '/:tenant/:area/items/:slug', 'slug')

    const steps = traceFind(router, 'GET', '/shop/acme/items/42')
    const backtracks = steps.filter(s => s.kind === 'backtrack')

    expect(steps.some(s => s.kind === 'match-dynamic' && s.params?.item === '42')).toBe(true)
    expect(backtracks.length).toBe(1)
    expect(backtracks[0]!.depth).toBe(0)
    expect(backtracks[0]!.params).toEqual({})
    expect(steps.at(-1)!.kind).toBe('endpoint')
    expect(steps.at(-1)!.params).toEqual({ tenant: 'shop', area: 'acme', slug: '42' })
  })

  test('a lookup that exhausts every alternative ends in a single fail', () => {
    const steps = traceFind(build(), 'GET', '/users/admin/a/b')
    expect(steps.at(-1)!.kind).toBe('fail')
    expect(steps.filter(s => s.kind === 'fail').length).toBe(1)
    expect(steps.some(s => s.kind === 'backtrack')).toBe(true)
  })

  test('unambiguous lookups emit no dead-end or backtrack steps', () => {
    const router = build()
    for (const path of ['/users/42', '/users/admin/settings', '/nope', '/users']) {
      const kinds = traceFind(router, 'GET', path).map(s => s.kind)
      expect(kinds).not.toContain('dead-end')
      expect(kinds).not.toContain('backtrack')
    }
    expect(traceFind(router, 'GET', '/users/admin/settings').map(s => s.kind)).toEqual([
      'split', 'match-static', 'match-static', 'match-dynamic', 'endpoint',
    ])
  })

  test('traceFind agrees with find on ambiguous trees', () => {
    const router = new Reminist({ keys: ['GET'] })
      .add('GET', '/a/b/c/:x', 1)
      .add('GET', '/a/:p/c/d/:y', 2)
      .add('GET', '/:r/b/c', 3)
      .add('GET', '/files/static/:name', 4)
      .add('GET', '/files/[...path]', 5)
      .add('GET', '/docs/v1/:page', 6)
      .add('GET', '/docs/[[...slug]]', 7)

    const paths = [
      '/a/b/c', '/a/b/c/z', '/a/b/c/d/e', '/a/b/x', '/a/q/c/d/e', '/z/b/c', '/a', '/',
      '/files/static', '/files/static/x', '/files/static/x/y', '/files', '/files/other',
      '/docs', '/docs/v1', '/docs/v1/intro', '/docs/v1/a/b', '/docs/v2',
    ]

    for (const path of paths) {
      const real = router.find('GET', path)
      const last = traceFind(router, 'GET', path).at(-1)!
      expect(last.kind).toBe(real.node ? 'endpoint' : 'fail')
      if (real.node) {
        expect(last.params).toEqual({ ...real.params })
        expect(last.nodeName).toBe(real.node.name)
      }
    }
  })
})
