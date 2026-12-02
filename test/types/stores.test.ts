import { describe, expect, test } from 'bun:test'
import { expectTypeOf } from 'expect-type'
import { Reminist } from '../../src'

describe('Store types', () => {
  const api = new Reminist({ keys: ['GET', 'POST'] })
    .add('GET', '/users', { list: () => ['ana'] })
    .add('POST', '/users', { create: (name: string) => name })
    .add('GET', '/users/:id', { show: (id: string) => id })

  test('the same path keeps the store of each key', () => {
    const created = api.find('POST', '/users')
    const listed  = api.find('GET', '/users')

    expectTypeOf(created.node!.store).toEqualTypeOf<{ create: (name: string) => string }>()
    expectTypeOf(listed.node!.store).toEqualTypeOf<{ list: () => string[] }>()
    // @ts-expect-error `list` belongs to GET
    expect(created.node!.store.list).toBeUndefined()
    expect(created.node!.store.create('bia')).toBe('bia')
    expect(listed.node!.store.list()).toEqual(['ana'])
  })

  test('a path known only at run time gives the union of the stores of the key', () => {
    const router = new Reminist({ keys: ['GET', 'POST'] })
      .add('GET', '/users/:id', { handle: (id: string) => `user ${id}` })
      .add('GET', '/posts/:id', { handle: (id: string) => `post ${id}`, draft: true })
      .add('POST', '/posts', 'created')

    function serve(pathname: string): string {
      const { node, params } = router.find('GET', pathname)
      if (!node) return 'not found'
      expectTypeOf(params).toEqualTypeOf<Record<string, string>>()
      return node.store.handle(params.id!)
    }

    expect([serve('/users/1'), serve('/posts/2'), serve('/x')]).toEqual(['user 1', 'post 2', 'not found'])

    const path: string = '/posts'
    expectTypeOf(router.find('POST', path).node!.store).toEqualTypeOf<string>()
    const runtime = router.find('GET', path).node?.store
    expectTypeOf(runtime).not.toBeNever()
    expect(runtime).toBeUndefined()
    // @ts-expect-error the store is a handler, not a number
    const wrong: number = router.find('GET', '/posts/1').node!.store
    expect(typeof wrong).toBe('object')

    const key: 'GET' | 'POST' = path === '/posts' ? 'POST' : 'GET'
    expectTypeOf(router.find(key as 'GET' | 'POST', path).node!.store).extract<string>().toEqualTypeOf<string>()
  })

  test('a pattern may also be a static route, so it gives the union too', () => {
    const router = new Reminist({ keys: ['GET'] }).add('GET', '/users/me', 'me' as const).add('GET', '/users/:id', 'user' as const)
    const id: string = 'me'

    expectTypeOf(router.find('GET', `/users/${id}`).node!.store).toEqualTypeOf<'me' | 'user'>()
    expect(router.find('GET', `/users/${id}`).node!.store).toBe('me')
  })

  test('a literal path that matches no known route has no precise type', () => {
    const miss = api.find('POST', '/users/1')
    expectTypeOf(miss.params.id).toEqualTypeOf<string | undefined>()
    expect(miss.node).toBeNull()

    const untracked = new Reminist({ keys: ['GET'] })
    untracked.add('GET', '/a', 1)
    expectTypeOf(untracked.find('GET', '/a').node!.store).toEqualTypeOf<unknown>()
    const key: string = 'GET'
    expectTypeOf(new Reminist().find(key, '/a').node?.store).toEqualTypeOf<unknown>()
  })

  test('adding a template again replaces its store type, and deleting it removes it', () => {
    const replaced = new Reminist({ keys: ['GET'] }).add('GET', '/a', 'text').add('GET', '/b', true).add('GET', '/a/', 42)
    expectTypeOf(replaced.find('GET', '/a').node!.store).toEqualTypeOf<number>()
    expectTypeOf(replaced.find('GET', '/b/').node!.store).toEqualTypeOf<boolean>()
    expect(replaced.find('GET', '/a').node!.store).toBe(42)

    const deleted = replaced.delete('GET', '/a')
    const { node } = deleted.find('GET', '/a')
    if (node) expectTypeOf(node.store).toEqualTypeOf<boolean>()
    expect(node).toBeNull()

    const path: string = '/c'
    expectTypeOf(deleted.delete('GET', path).find('GET', '/b').node!.store).toEqualTypeOf<boolean>()
  })

  test('a template known only at run time makes every store of the key possible', () => {
    const route: string = '/a'
    const router = new Reminist({ keys: ['GET'] }).add('GET', '/b', 'text').add('GET', route, 42)
    expectTypeOf(router.find('GET', '/b').node!.store).toEqualTypeOf<string | number>()
    expect(router.find('GET', '/a').node!.store).toBe(42)

    const more = router.add('GET', route, true).add('GET', '/c', null)
    expectTypeOf(more.find('GET', '/c').node!.store).toEqualTypeOf<null | number | boolean>()
    expect(more.find('GET', '/a').node!.store).toBe(true)
  })

  test('a key known only at run time makes its store possible for every key', () => {
    const key: string = 'PUT'
    const router = new Reminist().add('GET', '/a', 1).add(key, '/a', 'text').add('GET', '/b', true)
    expectTypeOf(router.find('GET', '/b').node!.store).toEqualTypeOf<string | boolean>()
    expectTypeOf(router.find('PUT', '/a').node!.store).toEqualTypeOf<string>()
    expect(router.find('PUT', '/a').node!.store).toBe('text')
  })

  test('a router without fixed keys is typed by key as well', () => {
    const router = new Reminist().add('GET', '/a', 1).add('PUT', '/a', 'text')
    expectTypeOf(router.find('GET', '/a').node!.store).toEqualTypeOf<number>()
    const key: string = 'PUT'
    expectTypeOf(router.find(key, '/a').node!.store).toEqualTypeOf<string | number>()
    expect(router.find(key, '/a').node!.store).toBe('text')
  })
})
