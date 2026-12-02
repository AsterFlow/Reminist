import { heapStats } from 'bun:jsc'
import { expect, test } from 'bun:test'
import { Reminist } from '../src'

const LOOKUPS   = 100_000
const PATH_SIZE = 200
const MAX_GROWTH = 2 * 1024 * 1024

function heapAfterGc(): number {
  Bun.gc(true)
  return heapStats().heapSize
}

/** Looks up distinct paths and returns how many bytes are still held afterwards. */
function heldAfterLookups(path: (index: number) => string): number {
  const router = new Reminist({ keys: ['GET'] })
    .add('GET', '/users/:id', 'user')
    .add('GET', '/files/*', 'files')

  for (let i = 0; i < 1000; i++) router.find('GET', path(-i - 1))

  const before = heapAfterGc()
  for (let i = 0; i < LOOKUPS; i++) router.find('GET', path(i))
  const held = heapAfterGc() - before

  // Keeps the router alive until after the measurement.
  expect(router.getRoutes('GET')).toEqual(['/users/:id', '/files/*'])
  return held
}

const filler = 'x'.repeat(PATH_SIZE)

test('misses do not keep the requested paths', () => {
  expect(heldAfterLookups(i => `/missing/${i}/${filler}`)).toBeLessThan(MAX_GROWTH)
})

test('matches do not keep the requested paths', () => {
  expect(heldAfterLookups(i => `/users/${i}${filler}`)).toBeLessThan(MAX_GROWTH)
  expect(heldAfterLookups(i => `/files/${i}/${filler}`)).toBeLessThan(MAX_GROWTH)
})

test('looking up an unknown key does not create a tree for it', () => {
  const router = new Reminist({ keys: ['GET'] }).add('GET', '/users/:id', 'user')
  const trees  = () => Object.keys(router['rootNodes'])

  expect(router.find('PROPFIND' as 'GET', '/users/1').node).toBeNull()
  router.delete('PROPFIND' as 'GET', '/users/:id')
  expect(trees()).toEqual(['GET'])
})
