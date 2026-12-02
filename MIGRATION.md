# Migrating from Reminist 1.x to 2.0

`new Reminist`, `add`, `find`, `has`, `delete`, `getRoutes` and `getRoot` keep their signatures. Most projects only need to check steps 1 to 3.

| Step | Affects you if |
| :--- | :--- |
| [1. Conflicting routes](#1-a-dynamic-route-and-a-route-that-accepts-anything-cannot-share-a-parent) | `add` throws `[Reminist] Cannot add ...` after the upgrade |
| [2. New matches](#2-paths-that-gave-no-match-may-now-match) | you relied on a path giving no match |
| [3. Refused templates](#3-templates-that-could-not-work-are-refused) | a template has segments after `*`, repeated names or `//` |
| [4. Parameters](#4-parameters-of-a-miss-and-of-static-routes) | you read `params` without checking `node`, or call `params.hasOwnProperty` |
| [5. Types](#5-stricter-types) | you read parameters the route does not have, or write the type `Reminist<...>` yourself |
| [6. `Node` fields](#6-node-has-one-parameter-child) | you walk the tree yourself |
| [7. `NullProtoObj`](#7-nullprotoobj-is-no-longer-exported) | you import it |

## 1. A dynamic route and a route that accepts anything cannot share a parent

1.x accepted `/files/:name` next to `/files/*`, but the pair only half worked: `/files/a/b` gave no match, because the lookup chose `:name` and never came back to `*`. In 2.0 a parent has one parameter segment, and `add` refuses the second one with an error that names both routes.

```typescript
// 1.x: accepted
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/files/:name', 'one file')
  .add('GET', '/files/*', 'any path')

router.find('GET', '/files/a/b').node // null
```

These pairs were accepted by 1.x and are refused now, in any order and at any level, the root included:

- `:name` or `[name]` with `[[name]]`, `[...path]`, `[[...path]]` or `*`
- `[[name]]`, `[...path]`, `[[...path]]` and `*` with each other

`:id` with `:userId`, and `:id` with `[id]`, were already refused.

Choose one of these layouts.

**Give each route its own static segment.** Best when both routes really exist and you control the URLs.

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/files/by-name/:name', 'one file')
  .add('GET', '/files/tree/*', 'any path')

console.log(router.find('GET', '/files/by-name/a').node?.store) // one file
console.log(router.find('GET', '/files/tree/a/b').node?.store) // any path
```

**Keep the route that accepts anything and branch on the value.** Best when the URLs cannot change.

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/files/*', 'files')

function handle(path: string): string {
  const { node, params } = router.find('GET', path)
  if (!node) return 'not found'

  const rest = params['*'] ?? ''
  return rest.includes('/') ? `path ${rest}` : `file ${rest}`
}

console.log(handle('/files/a')) // file a
console.log(handle('/files/a/b')) // path a/b
```

**Move a site-wide fallback out of the router.** For `/:slug` next to `/*`, use the miss itself.

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/:slug', 'page')

const page = (path: string) => router.find('GET', path).node?.store ?? 'fallback'

console.log(page('/about')) // page
console.log(page('/a/b/c')) // fallback
```

A static segment next to a parameter is still fine: `/files/latest` and `/files/:name` can share a parent.

## 2. Paths that gave no match may now match

When the static choice leads nowhere, 2.0 goes back and tries the parameter. 1.x stopped and found nothing for this path:

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/users/:id', 'user')
  .add('GET', '/users/admin/:section', 'admin section')

console.log(router.find('GET', '/users/admin').node?.store) // user
```

A trailing slash is now ignored on routes without parameters too: `/about/` finds `/about`, as `/users/1/` already found `/users/:id`. If you need either path to answer differently, register it as its own static route.

The opposite happens with `//`: a parameter no longer matches an empty segment, so `/users//` gives no match for `/users/:id`. 1.x gave `{ id: '' }`. Collapse repeated slashes before `find` if your clients send them.

## 3. Templates that could not work are refused

`add` throws for templates that 1.x stored but never matched, or matched with a value missing.

| 1.x accepted | 2.0 |
| :--- | :--- |
| `/static/*/raw` | `/static/*`, and check the end of the value |
| `/orders/:id/items/:id` | `/orders/:order/items/:item` |
| `/files/[id` | `/files/[id]` |
| `/files/*rest` | `/files/[...rest]`, or `/files/*` with the value under `*` |
| `/a//b` | `/a/b` |
| `/x/:id?` | `/x/[[id]]` |
| `/x/:path*` | `/x/[[...path]]` |
| `/x/:id(\d+)` | `/x/:id`, and check the value after the lookup |

`[[id]]` now takes one segment or none. 1.x read it as `[[...id]]`, so it also matched `/blog/1/2`. Write `[[...id]]` if you need the rest of the path:

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/blog/[[id]]', 'post')
  .add('GET', '/docs/[[...path]]', 'docs')

console.log(router.find('GET', '/blog').node?.store) // post
console.log(router.find('GET', '/blog/1').params.id) // 1
console.log(router.find('GET', '/blog/1/2').node) // null
console.log(router.find('GET', '/docs/1/2').params.path) // 1/2
```

`/u/:id` and `/u/:id/` are one route now: adding the second replaces the store of the first, and `getRoutes` lists `/u/:id`.

## 4. Parameters of a miss and of static routes

On a miss, 1.x could return the parameters it had collected before giving up. They are now always empty. For the path below, 1.x gave a null node with `{ id: '4' }`. Check `node` first.

```typescript
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/events/:id/comments', 'comments')

const { node, params } = router.find('GET', '/events/4/photos')

console.log(node, Object.keys(params).length) // null 0
```

`params` has no prototype on every route. 1.x did that only when the route had parameters. Replace `params.hasOwnProperty(name)` with `Object.hasOwn(params, name)`.

## 5. Stricter types

- `/users/[id]` is typed as `{ id: string }`. It used to be `Record<string, string>`.
- Static segments after a parameter no longer widen the type: `/events/:id/comments` gives `{ id: string }`, so `params.other` is a type error.
- Catch-all parameters after a dynamic one are no longer lost: `/teams/:team/[...path]` gives `{ team: string, path: string }`.
- `[[id]]` stores its value under `id`. 1.x used `]`.
- A literal path that matches no known route gives `string | undefined` for every parameter.
- With a path known only at run time, `node.store` is the union of the stores of the key. It was `never`.
- The same template under two keys keeps one store type for each. If you wrote the context by hand, name each route with its key:

```diff
- type Routes = Reminist<{ '/users': Handler }, ['GET']>
+ type Routes = Reminist<{ 'GET /users': Handler }, ['GET']>
```

## 6. `Node` has one parameter child

A parent has at most one parameter segment, so the four fields became one. Its `type` says which kind it is.

| 1.x | 2.0 |
| :--- | :--- |
| `node.dynamicChild` | `node.parameterChild` with `type === NodeType.Dynamic` |
| `node.catchAllChild` | `node.parameterChild` with `type === NodeType.CatchAll` |
| `node.optionalCatchAllChild` | `node.parameterChild` with `type === NodeType.OptionalCatchAll` |
| `node.optionalCatchAllChild`, for `[[id]]` | `node.parameterChild` with `type === NodeType.OptionalDynamic` |
| `node.wildcardChild` | `node.parameterChild` with `type === NodeType.Wildcard` |
| `node.dynamicChildCount` | `node.parameterChild ? 1 : 0` |

```typescript
import { NodeType, Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] }).add('GET', '/users/:id', 'user')
const child  = router.getRoot('GET').staticChildren.users?.parameterChild

console.log(child?.type === NodeType.Dynamic, child?.paramName) // true id
```

## 7. `NullProtoObj` is no longer exported

It was an internal helper. Use `Object.create(null)` or a `Map`.

## TypeScript

`typescript` is no longer a peer dependency, so npm stops refusing to install Reminist next to TypeScript 6 or later. Remove any `--legacy-peer-deps` or `overrides` you added for it.
