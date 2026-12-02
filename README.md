<div align="center">

# Reminist

[![npm version](https://img.shields.io/npm/v/reminist?style=for-the-badge&colorA=302D41&colorB=f9e2af&logo=npm)](https://www.npmjs.com/package/reminist)
![license-info](https://img.shields.io/github/license/AsterFlow/Reminist?style=for-the-badge&colorA=302D41&colorB=f9e2af&logoColor=f9e2af)
![bundle-size](https://img.shields.io/bundlejs/size/Reminist?style=for-the-badge&colorA=302D41&colorB=3ac97b)

</div>

Reminist is a path router for TypeScript and JavaScript. You register route templates with any data you like, and it finds the template that matches a path, with the parameters typed from the template. It has no dependencies and no runtime-specific code.

Coming from 1.x? Read [MIGRATION.md](https://github.com/AsterFlow/Reminist/blob/main/MIGRATION.md): some pairs of routes that 1.x accepted are now refused.

## Install

```bash
npm install reminist
```

`bun add`, `pnpm add` and `yarn add` work too. The package ships ES modules, CommonJS and type declarations. TypeScript is optional.

## Quick start

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users/:id', { describe: (id: string) => `user ${id}` })
  .add('POST', '/users', { describe: (name: string) => `new user ${name}` })

const { node, params } = router.find('GET', '/users/10')

if (node) {
  console.log(params.id)                      // 10
  console.log(node.store.describe(params.id)) // user 10
}
```

`keys` are the groups routes are registered under, usually HTTP methods. Routes of different keys never affect each other.

Chain the calls to `add`, or keep the returned value. It is the same router, but its type knows the new route.

## Route syntax

A template is split at each `/`, and every segment has one of these forms:

| Kind | Segment | Example | Matches | Parameters |
| :--- | :--- | :--- | :--- | :--- |
| Static | `text` | `/about/contact` | exactly that text | none |
| Dynamic | `:name` or `[name]` | `/users/:id` | one segment | `{ id: '10' }` |
| Optional | `[[name]]` | `/users/[[id]]` | zero or one segment | `{ id: '' }` for `/users` |
| Catch-all | `[...name]` | `/docs/[...path]` | one or more segments | `{ path: 'guide/install' }` |
| Optional catch-all | `[[...name]]` | `/blog/[[...slug]]` | zero or more segments | `{ slug: '' }` for `/blog` |
| Wildcard | `*` | `/assets/*` | one or more segments | `{ '*': 'css/main.css' }` |

- Catch-all, optional catch-all and wildcard take the rest of the path, so they must be the last segment. An optional segment must be the last one too.
- One trailing slash is ignored, in templates and in paths: `/about` and `/about/` are the same route.
- A parameter never matches an empty segment: `/users//` and `/docs//etc` give no match. Repeated slashes after the first segment of a catch-all stay in its value (`a//b`).
- `find` expects only the pathname. Remove the query string first, or `/users/1?x=1` gives `{ id: '1?x=1' }`.
- Values are the raw text of the path. Reminist does not decode percent-encoding and does not resolve `..`. Before you open a file with a captured value, decode it, resolve it and check that the result is inside your directory.
- `params` has no prototype, so a parameter called `constructor` is safe. Use `Object.hasOwn(params, name)` instead of `params.hasOwnProperty(name)`.

## One parameter segment per parent

Under the same parent, a router accepts any number of static segments and **one** parameter segment. A second, different one is a conflict and `add` throws:

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/files/:name', 'one file')

try {
  router.add('GET', '/files/*', 'everything')
} catch (error) {
  console.log((error as Error).message)
}
// [Reminist] Cannot add GET "/files/*": it conflicts with "/files/:name". Under "/files",
// "*" (wildcard) and ":name" (dynamic) match the same requests, and a parent accepts
// only one parameter segment. Keep only one of them, or move one under its own static segment,
// such as "/files/all/*".
```

Both routes accept `/files/report.pdf`, and nothing in the templates says which one you meant. The router refuses the pair at startup instead of choosing for you. A refused `add` leaves the router as it was.

Every pair of different parameter segments conflicts:

| Under the same parent | Result |
| :--- | :--- |
| `:id` and `:id` (for example `/users/:id` and `/users/:id/posts`) | accepted, same segment |
| `new` and `:id` | accepted, static next to parameter |
| `:id` and `:userId` | conflict, two names for one segment |
| `:id` and `[id]` | conflict, use one spelling |
| `:id` and `[[id]]`, `[...path]`, `[[...path]]` or `*` | conflict |
| any two of `[[id]]`, `[...path]`, `[[...path]]` and `*` | conflict |

To serve both one segment and many, put the routes under different static segments, or register only the one that accepts everything and look at the captured value:

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/files/by-name/:name', 'one file')
  .add('GET', '/files/tree/*', 'a path inside the tree')

console.log(router.find('GET', '/files/by-name/report.pdf').node?.store) // one file
console.log(router.find('GET', '/files/tree/2026/report.pdf').node?.store) // a path inside the tree
```

## Templates that are refused

`add` also throws for a template that could never match or that would lose a value. The message has the template and the correction:

| Template | Why |
| :--- | :--- |
| `/static/*/raw` | nothing after `*`, `[...name]` or `[[...name]]` can match |
| `/files/[id`, `/x/:`, `/files/*rest` | not a valid parameter |
| `/x/:id?`, `/x/:path*`, `/x/:id(\d+)` | optional markers and patterns of other routers are not supported; write `[[id]]` or `[...path]`, and check the value after the lookup |
| `/[[lang]]/about` | an optional segment must be the last one |
| `/orders/:id/items/:id` | two parameters with one name |
| `/a//b` | an empty segment |

## Which route wins

1. A template without parameters that equals the path always wins.
2. Otherwise the path is read segment by segment, and the static segment is preferred over the parameter.
3. If the static choice leads nowhere, the search goes back and tries the parameter. Values captured on the abandoned attempt are discarded.

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/users/:id', 'user')
  .add('GET', '/users/admin/:section', 'admin section')

console.log(router.find('GET', '/users/admin/billing').node?.store) // admin section
console.log(router.find('GET', '/users/admin').node?.store)         // user
console.log(router.find('GET', '/users/admin').params.id)           // admin
```

The second lookup falls back to `:id` because `/users/admin` is not a route of its own.

The order in which routes are registered does not matter.

## API

### `new Reminist({ keys })`

Creates a router with the given groups.

### `add(key, path, store)`

Registers `path` and returns the router, typed with the new route. Adding the same path again replaces its `store`. Throws an `Error` on a [conflict](#one-parameter-segment-per-parent) and for a [malformed template](#templates-that-are-refused).

### `find(key, path)`

Returns `{ node, params }`. `node` is `null` when nothing matches, and `params` is then empty. `node.store` is what you passed to `add`. The requested path is not kept in memory after the call.

### `has(key, path)`

Whether `find` would return a node for that path.

### `delete(key, path)`

Removes the route registered with that template. Once it is gone, another kind of parameter may take its place.

### `getRoutes(key?)`

The registered templates of one key as an array, or of every key as an object.

### `getRoot(key)`

The root `Node` of a key, to inspect the tree. A node has `name`, `type` (a `NodeType`), `endpoint`, `store`, `staticChildren`, `parameterChild` and `paramNames`. Templates without parameters live in a separate index and are not part of the tree.

## Types

The path given to `find` selects the route, so `store` and `params` have precise types:

```typescript
import { Reminist, type ExtractParams } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/teams/[team]/files/[...path]', { kind: 'file' as const })

const { node, params } = router.find('GET', '/teams/core/files/docs/a.md')
const team: string | undefined = params.team
const path: string | undefined = params.path
const kind: 'file' | undefined = node?.store.kind
console.log(team, path, kind) // core docs/a.md file

type Params = ExtractParams<'/users/:id/posts/:post'> // { id: string, post: string }
const example: Params = { id: '1', post: '2' }
console.log(example.post) // 2
```

A server only knows the path at run time. Then `store` is the union of the stores of that key, and `params` is `Record<string, string>`. Give the stores of a key the same shape, and the union is ready to use:

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users/:id', { handle: (id: string) => `user ${id}` })
  .add('GET', '/posts/:id', { handle: (id: string) => `post ${id}` })
  .add('POST', '/posts', 'another shape, which GET never sees')

function serve(pathname: string): string {
  const { node, params } = router.find('GET', pathname)
  return node ? node.store.handle(params.id ?? '') : 'not found'
}

console.log(serve('/users/1')) // user 1
console.log(serve('/posts/2')) // post 2
console.log(serve('/about')) // not found
```

Stores are typed per key, so the same template under `GET` and `POST` keeps two separate types. A router that lost its types, because the value returned by `add` was not kept, gives `unknown` stores.

## Tracing a lookup

`reminist/trace` returns the steps of an insertion or a lookup, for visualizations and debugging. It is a separate entry point, so it adds nothing to a bundle that does not import it. It is experimental: step kinds and fields may change in a minor release.

```typescript
import { Reminist } from 'reminist'
import { traceAdd, traceFind } from 'reminist/trace'

const router = new Reminist({ keys: ['GET'] })
traceAdd(router, 'GET', '/users/:id')
traceAdd(router, 'GET', '/users/admin/:section')

console.log(traceFind(router, 'GET', '/users/admin').map(step => step.kind).join(', '))
// split, match-static, match-static, dead-end, backtrack, match-dynamic, endpoint
```

`traceFind` runs the same matcher as `find`, so a trace cannot disagree with the real result. `traceAdd` registers the route, and reports a conflict as a last step of kind `conflict` instead of throwing.

## Performance

Routes without parameters are answered by one lookup in an index. The others are stored in a **segment trie**, with one node per path segment. (A radix tree would split segments into shared prefixes; Reminist never does.) A lookup only follows the nodes that match the path, and visits each of them at most once, so adding unrelated routes does not slow it down.

[BENCHMARK.md](https://github.com/AsterFlow/Reminist/blob/main/BENCHMARK.md) has a comparison with Memoirist, Rou3 and Radix-Way, including the cases where Reminist is slower. Run it with:

```bash
bun run build
cd bench && bun install && bun src/index.ts
```

## Contributing

Issues and pull requests are welcome. Before sending one, run `bun run typecheck`, `bun test` and `bun run build`. Changes are listed in [CHANGELOG.md](https://github.com/AsterFlow/Reminist/blob/main/CHANGELOG.md).

## License

[MIT](https://github.com/AsterFlow/Reminist/blob/main/LICENSE.md)
