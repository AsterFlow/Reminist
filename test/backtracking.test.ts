import { describe, expect, test } from 'bun:test'
import { Reminist } from '../src'

describe('Reminist - Backtracking', () => {
  test('falls back to the dynamic sibling when the static child is not an endpoint', () => {
    const router = new Reminist({ keys: ['GET'] })
      .add('GET', '/users/:id', 'user')
      .add('GET', '/users/admin/:section', 'admin-section')

    const fallback = router.find('GET', '/users/admin')
    expect(fallback.node?.store).toBe('user')
    expect({ ...fallback.params }).toEqual({ id: 'admin' })
    expect(router.has('GET', '/users/admin')).toBe(true)

    const direct = router.find('GET', '/users/admin/settings')
    expect(direct.node?.store).toBe('admin-section')
    expect({ ...direct.params }).toEqual({ section: 'settings' })
  })

  test('backtracks across more than one level', () => {
    const router = new Reminist({ keys: ['GET'] })
      .add('GET', '/a/b/c/:x', 'deep-static')
      .add('GET', '/a/:p/c/d/:y', 'mid')
      .add('GET', '/:r/b/c', 'shallow')

    // a → b → c is a dead end (c is not an endpoint), then a → :p → c is too,
    // so the search has to return all the way to the root and take :r.
    const result = router.find('GET', '/a/b/c')
    expect(result.node?.store).toBe('shallow')
    expect({ ...result.params }).toEqual({ r: 'a' })

    const mid = router.find('GET', '/a/b/c/d/e')
    expect(mid.node?.store).toBe('mid')
    expect({ ...mid.params }).toEqual({ p: 'b', y: 'e' })

    expect(router.find('GET', '/a/b/c/z').node?.store).toBe('deep-static')
    expect(router.find('GET', '/a/b/x').node).toBeNull()
  })

  test('uses a catch-all as the alternative after a static child without endpoint', () => {
    const router = new Reminist({ keys: ['GET'] })
      .add('GET', '/files/static/:name', 'named')
      .add('GET', '/files/[...path]', 'catch-all')

    const shallow = router.find('GET', '/files/static')
    expect(shallow.node?.store).toBe('catch-all')
    expect({ ...shallow.params }).toEqual({ path: 'static' })

    const deep = router.find('GET', '/files/static/a/b')
    expect(deep.node?.store).toBe('catch-all')
    expect({ ...deep.params }).toEqual({ path: 'static/a/b' })

    const named = router.find('GET', '/files/static/readme')
    expect(named.node?.store).toBe('named')
    expect({ ...named.params }).toEqual({ name: 'readme' })
  })

  test('uses optional catch-all and wildcard as alternatives', () => {
    const optional = new Reminist({ keys: ['GET'] })
      .add('GET', '/docs/v1/:page', 'page')
      .add('GET', '/docs/[[...slug]]', 'docs')

    expect({ ...optional.find('GET', '/docs/v1').params }).toEqual({ slug: 'v1' })
    expect(optional.find('GET', '/docs/v1').node?.store).toBe('docs')
    expect({ ...optional.find('GET', '/docs/v1/a/b').params }).toEqual({ slug: 'v1/a/b' })
    expect({ ...optional.find('GET', '/docs').params }).toEqual({ slug: '' })
    expect(optional.find('GET', '/docs/v1/intro').node?.store).toBe('page')

    const wildcard = new Reminist({ keys: ['GET'] })
      .add('GET', '/assets/img/:name', 'img')
      .add('GET', '/assets/*', 'assets')

    expect(wildcard.find('GET', '/assets/img').node?.store).toBe('assets')
    expect({ ...wildcard.find('GET', '/assets/img').params }).toEqual({ '*': 'img' })
    expect({ ...wildcard.find('GET', '/assets/img/a/b').params }).toEqual({ '*': 'img/a/b' })
  })

  test('params collected on an abandoned branch do not leak into the result', () => {
    const router = new Reminist({ keys: ['GET'] })
      .add('GET', '/shop/:store/items/:item/reviews/:review', 'review')
      .add('GET', '/:tenant/:area/items/:slug', 'slug')

    // shop → :store → items → :item collects { store, item } and then dies.
    const result = router.find('GET', '/shop/acme/items/42')
    expect(result.node?.store).toBe('slug')
    expect({ ...result.params }).toEqual({ tenant: 'shop', area: 'acme', slug: '42' })
    expect(Object.keys(result.params).sort()).toEqual(['area', 'slug', 'tenant'])

    // A total miss after backtracking carries no params at all.
    const miss = router.find('GET', '/shop/acme/items/42/reviews')
    expect(miss.node).toBeNull()
    expect(Object.keys(miss.params)).toEqual([])
  })

  test('results do not bleed between consecutive lookups', () => {
    const router = new Reminist({ keys: ['GET'] })
      .add('GET', '/users/:id', 'user')
      .add('GET', '/users/admin/:section', 'admin-section')

    const first  = router.find('GET', '/users/admin')
    const second = router.find('GET', '/users/admin/billing')
    const third  = router.find('GET', '/users/admin')

    expect({ ...first.params }).toEqual({ id: 'admin' })
    expect({ ...second.params }).toEqual({ section: 'billing' })
    expect({ ...third.params }).toEqual({ id: 'admin' })
    expect(first.params).not.toBe(third.params)
  })

  test('a fully static route still wins over every alternative', () => {
    const router = new Reminist({ keys: ['GET'] })
      .add('GET', '/users/:id', 'user')
      .add('GET', '/users/admin/:section', 'admin-section')
      .add('GET', '/users/admin', 'admin')

    expect(router.find('GET', '/users/admin').node?.store).toBe('admin')
    expect({ ...router.find('GET', '/users/admin').params }).toEqual({})
  })

  test('unambiguous routes behave exactly as before', () => {
    const router = new Reminist({ keys: ['GET', 'POST'] })
      .add('GET', '/', 'root')
      .add('GET', '/user', 'user-list')
      .add('GET', '/user/:id', 'user')
      .add('GET', '/event/:id/comments', 'comments')
      .add('POST', '/event/:id/comment', 'comment')
      .add('GET', '/static/*', 'static')
      .add('GET', '/docs/[...slug]', 'docs')
      .add('GET', '/opt/[[...rest]]', 'opt')

    const cases: Array<['GET' | 'POST', string, string | null, Record<string, string>]> = [
      ['GET', '/', 'root', {}],
      ['GET', '/user', 'user-list', {}],
      ['GET', '/user/', 'user-list', {}],
      ['GET', '/user/123', 'user', { id: '123' }],
      ['GET', '/event/456/comments', 'comments', { id: '456' }],
      ['POST', '/event/789/comment', 'comment', { id: '789' }],
      ['GET', '/static/css/main.css', 'static', { '*': 'css/main.css' }],
      ['GET', '/docs/a/b', 'docs', { slug: 'a/b' }],
      ['GET', '/opt', 'opt', { rest: '' }],
      ['GET', '/opt/1/2', 'opt', { rest: '1/2' }],
      ['GET', '/event/456', null, {}],
      ['GET', '/event/456/comments/extra', null, {}],
      ['GET', '/docs', null, {}],
      ['GET', '/static', null, {}],
      ['GET', '/not/found', null, {}],
      ['POST', '/user/123', null, {}],
    ]

    for (const [method, path, store, params] of cases) {
      const result = router.find(method, path)
      expect((result.node?.store ?? null) as unknown).toBe(store)
      if (store !== null) expect({ ...result.params }).toEqual(params)
      expect(router.has(method, path)).toBe(store !== null)
    }
  })
})
