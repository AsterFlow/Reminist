---
description: "Install Reminist, add your routes and use find to see which one answers a request, with the values of the path."
---

# Install and first route

You add the route `/users/:id`, and someone asks for `/users/42`. Reminist takes that path and gives you the route, along with the value `id: "42"`.

## Install

::: code-group

```sh [npm]
npm install reminist
```

```sh [bun]
bun add reminist
```

```sh [pnpm]
pnpm add reminist
```

:::

The package has no dependencies, comes with its TypeScript types and works with both `import` and `require`.

## Your first route

With `add`, you create a route and store whatever you want in it. Later, `find` returns it with the values of the path:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users', 'list')
  .add('GET', '/users/:id', 'profile')
  .add('POST', '/users', 'new user')

const { node, params } = router.find('GET', '/users/42')

console.log(node?.store) // profile
console.log(params.id) // 42
```

`node` is the route that was found, and `node.store` is whatever you passed as the third argument of `add`. Here it's text, but it can be anything, such as the function that answers the request.

`keys` holds the groups of routes. In a server, those are the HTTP methods, so `GET /users` and `POST /users` are two routes.

The values of the path arrive in `params`, by name and always as text: the 42 in the example is `"42"`.

Keep the result of `add` in the variable, as in the example. That's how TypeScript knows the [params and the store of each route](/guide/types).

## When no route fits

A path without a route doesn't throw an error. You get `node` as `null` and an empty `params`:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] }).add('GET', '/users/:id', 'profile')

const path: string = '/photos/7'
const { node } = router.find('GET', path)

console.log(node ? node.store : 'not found') // not found
```

## Where to go next

- [How to write a route](/guide/routes): optional parameters, and parameters that take several parts of the path.
- [Reminist in a server](/guide/server): call the function you stored in the route.
- [Playground](/playground): type routes and a path and see which one answers.
