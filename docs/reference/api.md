---
description: "What each Reminist method takes and returns, and when add throws an error."
---

# Router API

A key is the name of a group of routes, such as `GET`. Each search only looks at the routes of one key.

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users/:id', 'profile')
  .add('POST', '/users', 'new user')

console.log(router.has('GET', '/users/42')) // true
console.log(router.getRoutes('GET')) // [ "/users/:id" ]

router.delete('GET', '/users/:id')
console.log(router.has('GET', '/users/42')) // false
```

| Method | What it does |
| --- | --- |
| `new Reminist({ keys })` | creates a router with these keys |
| `add(key, route, store)` | adds a route and returns the router, now with the type of the new route. What you pass in `store` comes back when the route is found. If the route already exists, the new `store` replaces the old one |
| `find(key, path)` | finds the route of a path and returns `{ node, params }` |
| `match(key, url)` | finds the route of a path, with or without a query, and returns only the `node` |
| `has(key, path)` | returns `true` if a route answers the path |
| `delete(key, route)` | removes a route and returns the router; write the route as in `add`, `/users/:id`, not `/users/42` |
| `getRoutes(key?)` | returns the list of routes of a key; without a key, an object with a list for each one |
| `getRoot(key)` | returns the first node of the tree where Reminist stores the routes of a key; routes without parameters aren't in it |

## What `find` returns {#find}

| Name | When no route answers | When a route answers |
| --- | --- | --- |
| `node` | `null` | the node of the route |
| `node.store` | | what you passed to `add` |
| `params` | an empty object | the values of the path by name, always as text |

`params` has no methods, so `params.hasOwnProperty` doesn't exist. To check if a name is there, use `Object.hasOwn(params, 'id')`.

## Just the route, without the values: `match` {#match}

Use `match` when you don't need the values, or when another library reads them, such as [url-ast](/guide/server#url-ast). It returns the `node`, or `null` when no route answers. It's also faster: in the test with 30 routes of every kind, in Bun, `match` takes 75 ns and `find` takes 88 ns.

`match` also accepts the query: `/users/42?tab=posts` finds `/users/:id`, while `find` would give you `42?tab=posts` as the `id`. It doesn't remove a `#`, though. Browsers don't send that part to the server, but if your URL has one, take it out first.

## When `add` throws an error {#errors}

`add` throws an error when the route is [written in a way it doesn't accept](/guide/routes#routes-that-are-refused) and when it [conflicts with another](/guide/search#conflicts). The refused route is left out, and the others keep working. `find` doesn't throw when no route answers: `node` is `null`.
