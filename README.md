# Reminist

<a href="https://www.npmjs.com/package/reminist"><img src="https://img.shields.io/npm/v/reminist?style=for-the-badge&amp;labelColor=0b1236&amp;color=1438f5&amp;logo=npm&amp;logoColor=ffffff" alt="npm version"></a> <a href="https://github.com/AsterFlow/Reminist/blob/main/LICENSE.md"><img src="https://img.shields.io/npm/l/reminist?style=for-the-badge&amp;labelColor=0b1236&amp;color=1438f5" alt="License"></a> <a href="https://bundlejs.com/?q=reminist"><img src="https://img.shields.io/bundlejs/size/reminist?style=for-the-badge&amp;labelColor=0b1236&amp;color=1438f5" alt="Bundle size"></a>

You add the routes of your site, each with a function or any other data. When someone opens `/users/42`, Reminist finds `/users/:id` and gives you what you stored there, with the id `42`. TypeScript knows the types of both. Reminist has no dependencies and works with any server.

**[Documentation and playground](https://asterflow.github.io/Reminist/)**, in English and Portuguese. The npm package also has a [one-page guide](https://github.com/AsterFlow/Reminist/blob/main/GUIDE.md) for AI agents.

Coming from 1.x? Read [MIGRATION.md](https://github.com/AsterFlow/Reminist/blob/main/MIGRATION.md): version 2 refuses some routes that 1.x accepted.

## Install

```bash
npm install reminist
```

`bun add`, `pnpm add` and `yarn add` work too. You can use `import` or `require`, in TypeScript or JavaScript.

## Add a route and find it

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

The keys are usually the HTTP methods. Each one has its own routes, so a search in `GET` never finds a `POST` route.

Chain the calls to `add`, as above, or keep what it returns. It's the same router, but TypeScript only knows about the new route through the returned value.

## How to write a route

A segment is the text between two slashes. You can write each one in these ways:

| Kind | Segment | Example | Accepts | `params` |
| :--- | :--- | :--- | :--- | :--- |
| Fixed text | `text` | `/about/contact` | exactly that text | none |
| Parameter | `:name` or `[name]` | `/users/:id` | one segment | `{ id: '10' }` |
| Optional parameter | `[[name]]` | `/users/[[id]]` | zero or one segment | `{ id: '' }` for `/users` |
| Rest of the path | `[...name]` | `/docs/[...path]` | one or more segments | `{ path: 'guide/install' }` |
| Rest, or nothing | `[[...name]]` | `/blog/[[...slug]]` | zero or more segments | `{ slug: '' }` for `/blog` |
| Rest, without a name | `*` | `/assets/*` | one or more segments | `{ '*': 'css/main.css' }` |

`[[name]]` and the three forms that take the rest of the path only work as the last segment.

One slash at the end makes no difference, in the route or in the path: `/about` and `/about/` are the same. But a parameter never takes an empty segment, so `/users//` and `/docs//etc` find no route. The only exception is in the forms that take the rest of the path: after the first segment, they keep repeated slashes in the value (`a//b`).

Take the query off before you call `find`. If you pass `/users/1?x=1`, the `id` comes out as `1?x=1`.

Values come exactly as they were in the path: `%20` is not decoded and `..` is not resolved. Before you open a file with one, decode it, resolve it and check that the result is inside your folder.

`params` has only the parameters of the route. `params.hasOwnProperty` and the other methods of an object don't exist there, so use `Object.hasOwn(params, name)`.

## Routes that can't be used together

`/files/:name` and `/files/*` would both answer `/files/report.pdf`. When two routes have different parameters in the same place, like these, `add` throws:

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

The routes you added before the error keep working.

Each place takes any number of fixed texts, but only one parameter:

| In the same place | Result |
| :--- | :--- |
| `:id` and `:id` (for example `/users/:id` and `/users/:id/posts`) | accepted, it's the same parameter |
| `new` and `:id` | accepted, `new` is fixed text |
| `:id` and `:userId` | refused, two names for one value |
| `:id` and `[id]` | refused, write it the same way in both |
| `:id` and `[[id]]`, `[...path]`, `[[...path]]` or `*` | refused |
| any two of `[[id]]`, `[...path]`, `[[...path]]` and `*` | refused |

If you need one route for a single segment and another for many, start each with a different fixed text, or add only `/files/*` and check its value.

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/files/by-name/:name', 'one file')
  .add('GET', '/files/tree/*', 'a path inside the tree')

console.log(router.find('GET', '/files/by-name/report.pdf').node?.store) // one file
console.log(router.find('GET', '/files/tree/2026/report.pdf').node?.store) // a path inside the tree
```

## Routes that `add` refuses

`add` also throws if a route could never answer, or would lose a value. The message shows the route and the reason:

| Route | Why |
| :--- | :--- |
| `/static/*/raw` | `*`, `[...name]` and `[[...name]]` take everything that comes after them |
| `/files/[id`, `/x/:`, `/files/*rest` | not a valid parameter |
| `/x/:id?`, `/x/:path*`, `/x/:id(\d+)` | `?`, `*` and patterns after a name are not supported; write `[[id]]` or `[[...path]]`, and check the value after the search |
| `/[[lang]]/about` | an optional parameter must be the last segment |
| `/orders/:id/items/:id` | two parameters have the same name |
| `/a//b` | there is an empty segment |

## Which route answers when two match

Fixed text beats a parameter, no matter which you added first. If it doesn't lead to a route, the search goes back and tries the parameter in the same place:

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/users/:id', 'user')
  .add('GET', '/users/admin/:section', 'admin section')

console.log(router.find('GET', '/users/admin/billing').node?.store) // admin section
console.log(router.find('GET', '/users/admin').node?.store)         // user
console.log(router.find('GET', '/users/admin').params.id)           // admin
```

Nobody added a `/users/admin` route, so `/users/:id` answers, with `admin` as the id.

## Methods

### `new Reminist({ keys })`

Creates a router. `keys` lists the groups of routes, such as `['GET', 'POST']`.

### `add(key, path, store)`

Adds a route with your data in `store`, and returns the router with the type of the new route. If the route exists, the new `store` replaces the old one. Throws an `Error` if the route [conflicts with another](#routes-that-cant-be-used-together) or is one that [`add` refuses](#routes-that-add-refuses).

### `find(key, path)`

Returns `{ node, params }`. `node.store` is what you passed to `add`, and `params` has the values of the path. If no route matches, `node` is `null` and `params` is empty.

### `match(key, url)`

Returns only the `node`, or `null`, without reading the values. The path can have its query, as in `/users/42?tab=posts`. Use it when another library reads the values, such as [url-ast](https://github.com/AsterFlow/url-ast).

### `has(key, path)`

Returns `true` if some route answers the path.

### `delete(key, path)`

Removes a route, written as in `add`. Once `/files/:name` is gone, you can add `/files/*`.

### `getRoutes(key?)`

Returns an array with the routes of one key or, without a key, an object with the routes of all of them.

### `getRoot(key)`

Returns the first `Node` of the tree of a key. It's for tools that inspect the routes. A node has `name`, `type` (a `NodeType`), `endpoint`, `store`, `staticChildren`, `parameterChild` and `paramNames`. Routes without parameters are not in this tree, but `getRoutes` lists them.

## What TypeScript knows

When the path is written in your code, `store` and `params` have the types of the route that answers it:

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

In a server, the path only arrives with the request, so `store` can be the data of any route of that key, and `params` is `Record<string, string>`. If all the routes of a key store data of the same shape, you can use `store` without checking its type:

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

The same route can store one type in `GET` and another in `POST`. If `store` is `unknown`, the code didn't keep the router that `add` returned.

## Why a route did not answer

When a search doesn't give the route you expected, `reminist/trace` shows each step it took. It does the same for `add`. It's a separate import, so it adds nothing to your bundle if you don't use it. It's experimental: the steps and their fields may change in a minor version.

```typescript
import { Reminist } from 'reminist'
import { traceAdd, traceFind } from 'reminist/trace'

const router = new Reminist({ keys: ['GET'] })
traceAdd(router, 'GET', '/users/:id')
traceAdd(router, 'GET', '/users/admin/:section')

console.log(traceFind(router, 'GET', '/users/admin').map(step => step.kind).join(', '))
// split, match-static, match-static, dead-end, backtrack, match-dynamic, endpoint
```

Here the search goes into `admin`, finds no route there and goes back to try `:id`. `traceFind` finds the same route as `find`. `traceAdd` really adds the route, but it doesn't throw on a conflict: its last step is `conflict`.

## Performance

In a test that mixes 30 routes of every kind, in Bun, one `find` takes 88 ns (billionths of a second). The default router of Hono takes 549 ns. `match` takes 75 ns, but it doesn't read `params`.

Reminist doesn't always win. On a route without parameters, Radix-Way takes 31 ns and `find` takes 53. The [performance page](https://asterflow.github.io/Reminist/project/performance) compares eight routers in Bun and Node, and shows every case where Reminist loses.

[BENCHMARK.md](https://github.com/AsterFlow/Reminist/blob/main/BENCHMARK.md) has a second test, against Memoirist, Rou3 and Radix-Way, that also measures how long it takes to add the routes. To run it:

```bash
bun run build
cd bench && bun install && bun src/index.ts
```

## Contributing

Issues and pull requests are welcome. Before you send one, run `bun run typecheck`, `bun test` and `bun run build`. What changed in each version is in [CHANGELOG.md](https://github.com/AsterFlow/Reminist/blob/main/CHANGELOG.md).

## License

[MIT](https://github.com/AsterFlow/Reminist/blob/main/LICENSE.md)
