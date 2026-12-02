import { describe, expect, test } from 'bun:test'
import { Reminist } from '../src'

describe('Reminist - Templates', () => {
  test.each([
    ['/files/[id', '"[id" is not a valid parameter'],
    ['/files/[[id]', '"[[id]" is not a valid parameter'],
    ['/files/[id]x', '"[id]x" is not a valid parameter'],
    ['/files/[]', '"[]" is not a valid parameter'],
    ['/files/[..id]', '"[..id]" is not a valid parameter'],
    ['/files/[...]', '"[...]" is not a valid parameter'],
    ['/files/*rest', '"*rest" is not a valid parameter'],
    ['/x/:id?', '":id?" has an optional marker or a pattern, which are not supported. Write "[[name]]"'],
    ['/x/:id(\\d+)', '":id(\\d+)" has an optional marker or a pattern'],
    ['/x/:id([a-z]+)', '":id([a-z]+)" has an optional marker or a pattern'],
    ['/x/[id?]', '"[id?]" has an optional marker or a pattern'],
    ['/x/:path*', '":path*" has an optional marker or a pattern'],
    ['/[[lang]]/about', '"[[lang]]" may be absent, so it must be the last segment'],
    ['/x/:', '":" is not a valid parameter'],
    ['/static/*/raw', '"/raw" would never match. Make "*" the last segment.'],
    ['/docs/[...path]/edit/:id', '"/edit/:id" would never match. Make "[...path]" the last segment.'],
    ['/o/:id/i/[id]', 'the parameter "id" appears twice'],
    ['/a//b', 'it has an empty segment'],
  ])('refuses %s and leaves the router unchanged', (template, reason) => {
    const router = new Reminist({ keys: ['GET'] })

    expect(() => router.add('GET', template, 1)).toThrow(`[Reminist] Cannot add GET "${template}": `)
    expect(() => router.add('GET', template, 1)).toThrow(reason)
    expect(router.getRoutes('GET')).toEqual([])
    expect(router.getRoot('GET').childCount).toBe(0)
  })

  test.each([['/about', '/about'], ['/t/:id', '/t/1']])('%s is one route however its slashes are written', (template, path) => {
    const router = new Reminist({ keys: ['GET'] }).add('GET', template, 'one').add('GET', `${template}/`, 'two')

    expect(router.getRoutes('GET')).toEqual([template])
    for (const request of [path, `${path}/`, path.slice(1)]) expect(router.find('GET', request).node?.store as string).toBe('two')

    router.delete('GET', template)
    expect(router.getRoutes('GET')).toEqual([])
    expect(router.find('GET', path).node).toBeNull()

    router.add('GET', `${template}/`, 'three')
    expect(router.find('GET', path).node?.store as string).toBe('three')
    router.delete('GET', template)
    expect(router.getRoutes('GET')).toEqual([])
  })

  test('the empty template is the root', () => {
    const router = new Reminist({ keys: ['GET'] }).add('GET', '', 'root')
    expect(router.find('GET', '/').node?.store).toBe('root')
    expect(router.getRoutes('GET')).toEqual(['/'])
  })
})

describe('Reminist - Empty segments of a request', () => {
  const router = new Reminist({ keys: ['GET'] })
    .add('GET', '/users/:id', 'user')
    .add('GET', '/users/:id/edit', 'edit')
    .add('GET', '/docs/[...path]', 'docs')
    .add('GET', '/blog/[[...slug]]', 'blog')
    .add('GET', '/assets/*', 'asset')

  test.each(['/users//', '/users//edit', '/docs//', '/docs//etc/passwd', '/blog//', '/blog//etc', '/assets//etc/passwd', '//users/1'])('%s gives no match', (path) => {
    expect(router.find('GET', path).node).toBeNull()
    expect(router.has('GET', path)).toBe(false)
  })

  test('a repeated slash inside the value of a rest parameter is kept', () => {
    expect({ ...router.find('GET', '/docs/a//b').params }).toEqual({ path: 'a//b' })
  })
})
