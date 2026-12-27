---
description: "How TypeScript works out the types of the params and the store from the routes you add."
---

# Types of params and store

TypeScript reads each route you pass to `add`. If the path is written in the code and you get a name in `params` wrong, the editor shows the error. And what you stored in the route comes back in `node.store` with the same type. In the examples, hover over a name to see its type.

## A path written in the code {#a-path-written-in-the-code}

If the path is fixed text, TypeScript knows which route answers. Here `params` only has `team` and `path`, and `store.page` is a `string`:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/teams/:team/files/[...path]', { page: 'file' })

const { node, params } = router.find('GET', '/teams/design/files/logo.svg')

console.log(params.team, params.path) // design logo.svg
console.log(node?.store.page) // file
```

## A path that comes from a request {#a-path-that-arrives-in-a-request}

The path of a request can be any `string`, and TypeScript has no way to know which route answers. That's why `params` accepts any name, and `node.store` can be what you stored in any of the `GET` routes. Here they all store functions with the same parameters, so you can call `node.store` without checking which one came back:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/users/:id', (id: string) => `user ${id}`)
  .add('GET', '/posts/:id', (id: string) => `post ${id}`)

function answer(path: string) {
  const { node, params } = router.find('GET', path)
  return node ? node.store(params.id ?? '') : 'not found'
}

console.log(answer('/posts/7')) // post 7
```

## Just the type of the params, without a router {#only-the-values-of-a-route}

If the function that uses the `params` is in another file, pass the text of the route to `ExtractParams` and use the type it gives you:

```ts
import type { ExtractParams } from 'reminist'

type Params = ExtractParams<'/users/:id/posts/:post'>

const values: Params = { id: '42', post: '7' }
console.log(values.post) // 7
```

## When the new route is missing from the type {#keep}

If you just write `router.add(...)` and don't keep the result, `find` finds the new route, but TypeScript doesn't know it exists. It can't change the type of a variable that was already created. Chain the calls, as in the examples above, or keep what the last `add` returns in a variable. If the type has no routes at all, `node.store` is `unknown`.
