import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'

const root = join(import.meta.dir, '..')

/** Text after `// ` in the example, one entry per comment that documents printed output. */
function documentedOutput(code: string): string {
  return [...code.matchAll(/console\.log\(.*\)\s*\/\/ (.+)$|^\/\/ (.+)$/gm)].map(match => match[1] ?? match[2]).join(' ')
}

/** Prints the values written as `params.id // "42"`, so that they are checked too. */
const printValues = (code: string) => code.replace(/^([a-z][\w?.]*) (?=\/\/ ")/gm, 'console.log(JSON.stringify($1)) ')

/** The site is installed apart from the library, so the examples with url-ast only run when it is there. */
const urlAst = join(root, 'docs', 'node_modules', 'url-ast')
const pages = [...new Bun.Glob('{guide,reference,project}/*.md').scanSync(join(root, 'docs')), 'index.md'].map(page => `docs/${page}`)

test('the Portuguese pages have the examples of the English ones', async () => {
  for (const page of pages) {
    const examples = async (file: string) => (await Bun.file(join(root, file)).text()).match(/^```ts\n[\s\S]*?^```/gm)
    expect(await examples(page.replace('docs/', 'docs/pt-BR/'))).toEqual(await examples(page))
  }
})

test('the Portuguese pages have the sections of the English ones', async () => {
  // The English changelog is the file of the repository, which the page only includes, so its sections are not in it.
  for (const page of pages.filter(name => !name.endsWith('changelog.md'))) {
    const sections = async (file: string) => (await Bun.file(join(root, file)).text()).match(/^#{2,3} .*$/gm)?.map(title => `${title.indexOf(' ')} ${title.match(/\{#.+\}/)?.[0] ?? ''}`)
    expect(await sections(page.replace('docs/', 'docs/pt-BR/'))).toEqual(await sections(page))
  }
})

for (const file of ['README.md', 'GUIDE.md', 'MIGRATION.md', ...pages]) {
  const text     = await Bun.file(join(root, file)).text()
  const examples = [...text.matchAll(/^```(?:ts|typescript)\n([\s\S]*?)^```/gm)].map(match => printValues(match[1]!))
    // Examples that show 1.x code are marked as such and do not run on this version.
    .filter(code => !code.startsWith('// 1.x'))
    .filter(code => !code.includes("'url-ast'") || existsSync(urlAst))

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
            paths: { reminist: ['../../src/index.ts'], 'reminist/trace': ['../../src/trace.ts'], 'url-ast': ['../../docs/node_modules/url-ast'] },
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
