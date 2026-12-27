import { describe, expect, expectTypeOf, test } from 'bun:test'
import { Reminist } from '../src/index'

const create = () => new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/', 'home' as const)
  .add('GET', '/users/:id', 'profile' as const)
  .add('GET', '/users/me', 'me' as const)
  .add('GET', '/users/me/edit/:field', 'edit' as const)
  .add('GET', '/users/:id/posts', 'posts' as const)
  .add('GET', '/docs/[[page]]', 'docs' as const)
  .add('GET', '/files/[...path]', 'files' as const)
  .add('POST', '/users', 'new user' as const)

describe('match', () => {
  test.each([
    ['/', 'home'], ['', 'home'], ['?a=1', 'home'], ['/?a=1', 'home'],
    ['/users/42', 'profile'], ['/users/42/', 'profile'], ['users/42', 'profile'],
    ['/users/42?tab=posts', 'profile'], ['/users/42/?tab=posts', 'profile'],
    ['/users/42?', 'profile'], ['/users/42?to=/users/me/posts', 'profile'], ['/users/42?a=1#top', 'profile'],
    ['/users/me?a', 'me'], ['/users/me/posts?page=2', 'posts'],
    ['/docs?a=1', 'docs'], ['/docs/?a=1', 'docs'], ['/docs/install?a=1', 'docs'], ['/files/a/b?c/d', 'files'],
    ['/files?a/b', null], ['/users?id=42', null], ['/users/?id=42', null], ['/users//?a', null], ['/nothing', null],
  ])('%s gives %s', (url, store) => {
    const node = create().match('GET', url)
    expect(node === null ? null : node.store as string).toBe(store)
  })

  test('gives the node that find gives for the path', () => {
    const router = create()
    for (const path of ['/', '/users/42', '/users/me', '/users/me/posts', '/users/me/edit/name', '/docs', '/files/a/b', '/x', '/users//']) {
      const { node } = router.find('GET', path)
      for (const end of ['', '?q=1', '?', '?q=/a#b']) expect<unknown>(router.match('GET', path + end)).toBe(node)
    }
  })

  test('separates the keys, and forgets a deleted route', () => {
    const router = create()
    expect(router.match('POST', '/users?a=1')?.store).toBe('new user')
    expect(router.match('POST', '/users/42')).toBeNull()
    router.delete('GET', '/users/me')
    expect<unknown>(router.match('GET', '/users/me?a=1')?.store).toBe('profile')
  })

  test('knows the type of the store, with and without a query', () => {
    const router = create()
    expectTypeOf(router.match('GET', '/users/42/posts')!.store).toEqualTypeOf<'posts'>()
    expectTypeOf(router.match('GET', '/users/42/posts?page=2#top')!.store).toEqualTypeOf<'posts'>()
    expectTypeOf(router.match('POST', '/users?a=/b?c')!.store).toEqualTypeOf<'new user'>()
    const url: string = '/users/42'
    expectTypeOf(router.match('GET', url)!.store).toEqualTypeOf<'home' | 'profile' | 'me' | 'edit' | 'posts' | 'docs' | 'files'>()
  })
})
