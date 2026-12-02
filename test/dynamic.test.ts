import { describe, expect, test } from 'bun:test'
import { Reminist } from '../src'

describe('Reminist - Dynamic & Catch-all Routes', () => {
  test('should find a dynamic route and extract param (:)', () => {
    const router = new Reminist({ keys: ['get'] })
      .add('get', '/users/:id', { component: 'UserProfile' })

    const result = router.find('get', '/users/123-abc')

    expect(result.node).not.toBeNull()
    expect(result.params).toEqual({ id: '123-abc' })
  })

  test('should find a dynamic route and extract param ([])', () => {
    const router = new Reminist({ keys: ['get'] })
      .add('get', '/users/[id]', { component: 'UserProfile' })

    const result = router.find('get', '/users/123-abc')

    expect(result.node).not.toBeNull()
    expect(result.params).toEqual({ id: '123-abc' })
  })

  test('should find a route with multiple dynamic params', () => {
    const router = new Reminist({ keys: ['get'] })
      .add('get', '/products/[category]/[productId]', { component: 'ProductPage' })

    const result = router.find('get', '/products/electronics/456')

    expect(result.node).not.toBeNull()
    expect(result.params).toEqual({ category: 'electronics', productId: '456' })
  })

  test('should find a catch-all route and extract slug', () => {
    const router = new Reminist({ keys: ['get'] })
      .add('get', '/docs/[...slug]', { component: 'DocsPage' })
    
    const result = router.find('get', '/docs/getting-started/installation')

    expect(result.node).not.toBeNull()
    expect(result.params).toEqual({ slug: 'getting-started/installation' })
  })

  test('should handle optional catch-all route with and without path', () => {
    const router = new Reminist({ keys: ['get'] })
      .add('get', '/gallery/[[...slug]]', { component: 'GalleryPage' })

    const baseResult = router.find('get', '/gallery')
    expect(baseResult.node).not.toBeNull()
    expect(baseResult.params).toEqual({ slug: '' })

    const withPathResult = router.find('get', '/gallery/landscapes/ocean')
    expect(withPathResult.node).not.toBeNull()
    expect(withPathResult.params).toEqual({ slug: 'landscapes/ocean' })
  })

  test.each(['', '/u', '/teams/:team'])('%s/[[id]] takes one segment or none', (parent) => {
    const router = new Reminist({ keys: ['get'] }).add('get', `${parent}/[[id]]`, 'user')
    const base   = parent.replace(':team', 'core')
    const team: Record<string, string> = parent.includes(':team') ? { team: 'core' } : {}

    for (const path of [base || '/', `${base}/`]) {
      expect(router.find('get', path).node?.store).toBe('user')
      expect({ ...router.find('get', path).params }).toEqual({ ...team, id: '' })
    }
    expect({ ...router.find('get', `${base}/a`).params }).toEqual({ ...team, id: 'a' })

    for (const path of [`${base}/a/b`, `${base}/a//`, `${base || '/x'}//`]) {
      expect(router.find('get', path).node).toBeNull()
      expect({ ...router.find('get', path).params }).toEqual({})
    }
  })

  test('[[id]] next to a static segment, and after it is deleted', () => {
    const router = new Reminist({ keys: ['get'] }).add('get', '/u/[[id]]', 'user').add('get', '/u/new/form', 'form')

    expect({ ...router.find('get', '/u/new').params }).toEqual({ id: 'new' })
    router.delete('get', '/u/[[id]]')
    expect(router.find('get', '/u').node).toBeNull()
    expect(router.find('get', '/u/new/form').node?.store).toBe('form')
  })
})
