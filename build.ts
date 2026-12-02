import { build, type Options } from 'tsup'
import { cp, rm, writeFile } from 'fs/promises'
import { existsSync } from 'fs'

if (existsSync('dist')) await rm('dist', { recursive: true })

const ENTRIES = ['src/index.ts', 'src/trace.ts']

const sharedConfig: Options = {
  platform: 'node',
  entry: ENTRIES,
  bundle: true,
  minifyIdentifiers: true,
  minifySyntax: true,
  skipNodeModulesBundle: true,
  clean: true,
  dts: false,
  target: 'es2022',
  tsconfig: 'tsconfig.json',
}

await build({
  ...sharedConfig,
  format: 'cjs',
  outDir: 'dist/cjs',
})

await build({
  ...sharedConfig,
  format: 'esm',
  outDir: 'dist/mjs',
  splitting: true,
})

await build({
  entry: ENTRIES,
  format: 'esm',
  dts: {
    only: true,
  },
  outDir: 'dist/types',
})

// TypeScript reads a declaration file with the module format of the nearest package.json, so
// `require` needs its own copy next to the CommonJS build.
await cp('dist/types', 'dist/cjs', { recursive: true })

await writeFile('dist/cjs/package.json', JSON.stringify({ type: 'commonjs' }, null, 2))
await writeFile('dist/mjs/package.json', JSON.stringify({ type: 'module' }, null, 2))
