# Work on Reminist

Reminist is a router in TypeScript, without dependencies. `src/utils/letterTree.ts` has the radix tree that `find`, `match` and `has` search. `src/types/` repeats the same rules for inference. To use the library, read [GUIDE.md](GUIDE.md).

## Commands

| Command | When |
| --- | --- |
| `bun test`, `bun run typecheck` | before you finish |
| `bun run build` | before you test the package, `bench/` or the site: they read `dist/` |
| `bun install && bun run build`, in `docs/` | after a change in the site |
| `node src/site.mjs`, in `bench/` | after a change in the search; it writes `docs/data/numbers.json`, which the charts read |

## Rules

- A change in the search must not change a result. Compare the old and the new code with random routes and paths, and measure both in Node and in Bun: what is faster in one may be slower in the other.
- `find` creates as little as possible. Do not add an object, a closure or a cut of the text before the route is found.
- `match` reads no values. In a comparison with other routers, say so, or use `find`.
- No `any`, no `value!` and no `@ts-` comment in `src/`: `test/strict.test.ts` fails.
- `reminist/trace` follows the segments of the routes, and `find` follows their letters. A change in the rules needs both.
- Change the English page in `docs/` and the Portuguese one in `docs/pt-BR/` together. Page examples in `ts` run, and the comment after each `console.log` is compared with its result. Use `js` for a fragment.
