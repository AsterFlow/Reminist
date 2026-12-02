import { expect, test } from 'bun:test'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'

const root = join(import.meta.dir, '..')

/** Text after `// ` in the example, one entry per comment that documents printed output. */
function documentedOutput(code: string): string {
  return [...code.matchAll(/console\.log\(.*\)\s*\/\/ (.+)$|^\/\/ (.+)$/gm)].map(match => match[1] ?? match[2]).join(' ')
}

for (const file of ['README.md', 'MIGRATION.md']) {
  const text     = await Bun.file(join(root, file)).text()
  const examples = [...text.matchAll(/^```typescript\n([\s\S]*?)^```/gm)].map(match => match[1]!)
    // Examples that show 1.x code are marked as such and do not run on this version.
    .filter(code => !code.startsWith('// 1.x'))

  for (const [index, code] of examples.entries()) {
    test(`${file} example ${index + 1} type-checks and prints what it says`, async () => {
      // Inside the repository, so that `reminist` resolves through the paths below.
      const dir = await mkdtemp(join(root, 'test', '.docs-'))

      try {
        await Bun.write(join(dir, 'example.ts'), code)
        await Bun.write(join(dir, 'tsconfig.json'), JSON.stringify({
          extends: '../../tsconfig.json',
          compilerOptions: {
            noUnusedLocals: false,
            paths: { reminist: ['../../src/index.ts'], 'reminist/trace': ['../../src/trace.ts'] },
          },
          include: ['example.ts'],
        }))

        const types = Bun.spawnSync([process.execPath, 'x', 'tsc', '-p', dir], { cwd: root })
        expect(types.stdout.toString()).toBe('')

        const run = Bun.spawnSync([process.execPath, 'example.ts'], { cwd: dir })
        expect(run.stderr.toString()).toBe('')
        expect(run.stdout.toString().trim().replace(/\s+/g, ' ')).toBe(documentedOutput(code))
      } finally {
        await rm(dir, { recursive: true, force: true })
      }
    }, 30_000)
  }
}
