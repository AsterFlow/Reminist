import { describe, test, expect } from 'bun:test'
import { Reminist } from '../src'

describe('Reminist - Add Method', () => {
  test('should add a route successfully', () => {
    const reminist = new Reminist({ keys: ['get'] })
      .add('get', '/new-route', { component: 'New' })
    const result = reminist.find('get', '/new-route')
    expect(result.node).not.toBeNull()
  })

  test('refuses two parameter names under the same parent and names both routes', () => {
    const router = new Reminist({ keys: ['get'] })
      .add('get', '/monitor/:id', { component: 'New' })

    expect(() => router.add('get', '/monitor/:monitorId/check', { component: 'New' })).toThrow(new Error(
      '[Reminist] Cannot add get "/monitor/:monitorId/check": it conflicts with "/monitor/:id". ' +
      'Under "/monitor", ":monitorId" (dynamic) and ":id" (dynamic) match the same requests, ' +
      'and a parent accepts only one parameter segment. Use the same segment in both routes (":id" or ":monitorId").'
    ))
  })

  test('refuses a dynamic route next to a route that accepts anything, with the fix', () => {
    const router = new Reminist({ keys: ['GET'] }).add('GET', '/files/:name', 'file')

    expect(() => router.add('GET', '/files/*', 'all')).toThrow(new Error(
      '[Reminist] Cannot add GET "/files/*": it conflicts with "/files/:name". ' +
      'Under "/files", "*" (wildcard) and ":name" (dynamic) match the same requests, ' +
      'and a parent accepts only one parameter segment. ' +
      'Keep only one of them, or move one under its own static segment, such as "/files/all/*".'
    ))
    expect(router.add('GET', '/files/all/*', 'all').find('GET', '/files/all/a/b').node?.store).toBe('all')
  })

  const kinds = [':id', '[uid]', '[[oid]]', '[...path]', '[[...rest]]', '*']

  for (const parent of ['', '/users', '/users/:user']) {
    for (const first of kinds) {
      for (const second of kinds) {
        if (first === second) continue

        test(`refuses ${parent}/${second} after ${parent}/${first}, leaving the router unchanged`, () => {
          const router = new Reminist({ keys: ['get'] }).add('get', `${parent}/${first}`, 'first')

          expect(() => router.add('get', `${parent}/${second}`, 'second'))
            .toThrow(`Cannot add get "${parent}/${second}": it conflicts with "${parent}/${first}".`)
          expect(router.getRoutes('get')).toEqual([`${parent}/${first}`])
          expect(router.find('get', `${parent.replace(':user', '1')}/x`).node?.store).toBe('first')
        })
      }
    }
  }

  test('names a registered route even when the competing segment is not an endpoint', () => {
    const router = new Reminist({ keys: ['get'] })
      .add('get', '/users/:id/posts/:post', 'post')

    expect(() => router.add('get', '/users/*', 'all')).toThrow('it conflicts with "/users/:id/posts/:post"')
  })

  test('accepts the other kind again once the competing route is deleted', () => {
    const router = new Reminist({ keys: ['get'] }).add('get', '/files/:name', 'file')
    router.delete('get', '/files/:name')

    expect(router.add('get', '/files/*', 'all').find('get', '/files/a/b').node?.store).toBe('all')
  })

  test('does not compare routes of different keys', () => {
    const router = new Reminist({ keys: ['GET', 'PUT'] }).add('GET', '/files/:name', 'file').add('PUT', '/files/*', 'all')
    expect(router.find('PUT', '/files/a/b').node?.store).toBe('all')
  })

  test('should allow sharing the exact same dynamic segment or mixing static with dynamic', () => {
    const router = new Reminist({ keys: ['get'] })
      .add('get', '/users/new', { route: 'new' })
      .add('get', '/users/:id', { route: 'user' })
      .add('get', '/users/:id/posts', { route: 'posts' })

    expect(router.find('get', '/users/new').node?.store).toEqual({ route: 'new' })
    expect(router.find('get', '/users/42').params).toEqual({ id: '42' })
    expect(router.find('get', '/users/42/posts').params).toEqual({ id: '42' })
  })
})
