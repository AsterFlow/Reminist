import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const root = join(import.meta.dir, '../..')
let directory: string

beforeAll(async () => { directory = await mkdtemp(join(root, 'test/types/chain-')) })
afterAll(() => rm(directory, { recursive: true }))

/** Type-checks one chain of `routes` calls to `add`, and gives the errors and the instantiations. */
async function check(routes: number) {
  const calls = Array.from({ length: routes }, (_, i) => `  .add('${i % 2 ? 'GET' : 'POST'}', '/r${i}/:id', { n${i}: ${i} })`)
  const last  = routes - 1
  const file  = join(directory, `chain-${routes}.ts`)
  await writeFile(file, [
    'import { Reminist } from \'../../../src\'',
    'const router = new Reminist({ keys: [\'GET\', \'POST\'] })',
    ...calls,
    `export const store: number = router.find('GET', '/r${last}/5').node!.store.n${last}`,
    `export const id: string = router.find('GET', '/r${last}/5').params.id`,
  ].join('\n'))

  const { stdout } = Bun.spawnSync([
    'bun', 'x', 'tsc', '--noEmit', '--strict', '--skipLibCheck', '--module', 'esnext', '--moduleResolution', 'bundler',
    '--target', 'es2022', '--types', 'bun', '--extendedDiagnostics', file,
  ], { cwd: root })
  const output = stdout.toString()
  return { errors: output.match(/error TS.*/g) ?? [], instantiations: Number(output.match(/Instantiations:\s+(\d+)/)?.[1]) }
}

describe('A long chain of add', () => {
  test('keeps its types, at a cost that does not explode', async () => {
    const short = await check(50)
    const long  = await check(200)

    expect([...short.errors, ...long.errors]).toEqual([])
    // Four times the routes: quadratic is 16 times. It doubled with each route when a condition wrapped the context.
    expect(long.instantiations / short.instantiations).toBeLessThan(16)
  }, 60_000)
})
