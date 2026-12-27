import { describe, expect, test } from 'bun:test'
import { Glob } from 'bun'
import { expectTypeOf } from 'expect-type'
import ts from 'typescript'
import { Reminist } from '../src'
import { traceFind } from '../src/trace'

/** Where a source file leaves the type system: `any`, `value!` and comments that silence the compiler. */
function escapes(name: string, text: string): string[] {
  const file  = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true)
  const found = [...text.matchAll(/@ts-(ignore|nocheck|expect-error)/g)].map(match => `${name}: ${match[0]}`)

  const visit = (node: ts.Node): void => {
    if (node.kind === ts.SyntaxKind.AnyKeyword || ts.isNonNullExpression(node)) {
      const { line } = file.getLineAndCharacterOfPosition(node.getStart())
      found.push(`${name}:${line + 1}: ${node.parent.getText().slice(0, 80)}`)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return found
}

test('the source has no any, no non-null assertion and no silenced error', async () => {
  const found: string[] = []
  for await (const name of new Glob('src/**/*.ts').scan()) found.push(...escapes(name, await Bun.file(name).text()))
  expect(found).toEqual([])
})

describe('the type of a path agrees with the search', () => {
  const router = new Reminist({ keys: ['GET'] })
    .add('GET', '/', 'home' as const)
    .add('GET', '/users/:id', 'user' as const)
    .add('GET', '/files/[...path]', 'file' as const)
    .add('GET', '/docs/[[page]]', 'docs' as const)

  test('a parameter takes one segment', () => {
    const user = router.find('GET', '/users/42')
    expectTypeOf(user.params).toEqualTypeOf<{ id: string }>()
    expect(user.node?.store).toBe('user')
    expectTypeOf(router.find('GET', '/users/42/').params).toEqualTypeOf<{ id: string }>()
  })

  test('extra or empty segments select no route', () => {
    const long  = router.find('GET', '/users/1/2/3')
    const slash = router.find('GET', '/users/1//')
    const empty = router.find('GET', '/users//1')
    expectTypeOf(long.params).toEqualTypeOf<Record<string, string | undefined>>()
    expectTypeOf(slash.params).toEqualTypeOf<Record<string, string | undefined>>()
    expectTypeOf(empty.params).toEqualTypeOf<Record<string, string | undefined>>()
    expect([long.node, slash.node, empty.node]).toEqual([null, null, null])
  })

  test('a rest parameter takes many, and an optional one may be absent', () => {
    expectTypeOf(router.find('GET', '/files/a/b/c').params).toEqualTypeOf<{ path: string }>()
    expectTypeOf(router.find('GET', '/files').params).toEqualTypeOf<Record<string, string | undefined>>()
    expectTypeOf(router.find('GET', '/docs').params).toEqualTypeOf<{ page: string }>()
    expectTypeOf(router.find('GET', '/docs/a/b').params).toEqualTypeOf<Record<string, string | undefined>>()
    expect(router.find('GET', '/files').node).toBeNull()
    expect(router.find('GET', '/docs').node?.store).toBe('docs')
    expect(router.find('GET', '/docs/a/b').node).toBeNull()
  })
})

test('a route with thousands of segments does not overflow the stack', () => {
  const route  = `/:id${'/a'.repeat(50_000)}`
  const router = new Reminist({ keys: ['GET'] }).add('GET', route, 'deep')
  expect(router.find('GET', route.replace(':id', '7')).params).toEqual({ id: '7' })
  expect(router.has('GET', `${route}/b`)).toBe(false)
})

test('many routes that look alike are still told apart, also after a delete', () => {
  const router = new Reminist({ keys: ['GET'] })
  const names  = Array.from({ length: 2_000 }, (_, i) => `/item${String(i).padStart(5, '0')}x`)
  for (const [i, name] of names.entries()) router.add('GET', name, i).add('GET', `${name}/:id`, -i)
  for (const [i, name] of names.entries()) if (i % 3 === 0) router.delete('GET', name).delete('GET', `${name}/:id`)

  for (const [i, name] of names.entries()) {
    expect(router.find('GET', name).node?.store).toBe(i % 3 === 0 ? undefined : i)
    expect(router.find('GET', `${name}/5`).node?.store).toBe(i % 3 === 0 ? undefined : -i)
  }
  expect(traceFind(router, 'GET', '/item00001x/5').at(-1)?.kind).toBe('endpoint')
})

test('routes that share only some letters stay apart when one of them is deleted', () => {
  const routes = ['/a', '/ab', '/abc', '/abd/:id', '/ab/:id', '/ab/:id/x', '/é', '/éa/:id', '/日本', '/files/*', '/f/[[id]]', '/:id/[[tab]]']
  for (const deleted of routes) {
    const router = new Reminist({ keys: ['GET'] })
    for (const route of routes) router.add('GET', route, route)
    router.delete('GET', deleted)

    for (const route of routes) {
      if (route === deleted) continue
      const path = route.replace(':id', '1').replace('*', 'x/y').replace('[[id]]', '2').replace('[[tab]]', '3')
      expect(router.find('GET', path).node?.store).toBe(route)
    }
    router.add('GET', deleted, 'again')
    expect(router.find('GET', deleted.replace(/:id/, '1').replace(/\*/, 'x').replace(/\[\[\w+\]\]/, '3')).node?.store).toBe('again')
  }
})
