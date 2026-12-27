---
description: "How to use Reminist in Bun or Deno, and how to read numbers and the query with url-ast."
---

# Reminist in a server

In each route, store the function that answers its requests. When a request comes in, `find` gives you the function in `node.store` and the values of the path in `params`:

```ts
import { Reminist } from 'reminist'

type Handler = (params: Record<string, string | undefined>) => Response

const listUsers: Handler = () => Response.json(['Ana', 'Leo'])
const showUser: Handler = ({ id }) => Response.json({ id })

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/users', listUsers)
  .add('GET', '/users/:id', showUser)

function serve(request: Request): Response {
  const { pathname } = new URL(request.url)
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 })

  const { node, params } = router.find('GET', pathname)
  return node ? node.store(params) : new Response('Not found', { status: 404 })
}

const response = serve(new Request('https://example.com/users/42'))
console.log(await response.text()) // {"id":"42"}
```

`serve` takes a `Request` and returns a `Response`, standard web objects. Bun and Deno call a function like this for each request:

::: code-group

```js [Bun]
Bun.serve({ port: 3000, fetch: serve })
```

```js [Deno]
Deno.serve({ port: 3000 }, serve)
```

:::

## Be careful with values from outside {#values-that-come-from-outside}

Whoever makes the request can write anything in the path, and Reminist hands you the value without checking or changing it. Check it before you use it, especially file names. In `/files/*`, a request for `/files/..%2fsecret` gives you `..%2fsecret`. After `decodeURIComponent` it becomes `../secret`, a file outside the folder.

## Numbers and the query with url-ast {#url-ast}

With `find`, every value arrives as text, and the query (the part of the URL after `?`) isn't read. If you want `id` as a number and `tab` from the query, use [url-ast](https://asterflow.github.io/url-ast/), a library that reads values from URLs. In the route, store a url-ast `Template`, which says which values to read and their types. `match` finds the route, and the template reads the values:

```ts
import { Reminist } from 'reminist'
import { Template } from 'url-ast'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/users/:id', new Template('/users/:id.number?~tab'))

const url = '/users/42?tab=posts'
const request = router.match('GET', url)?.store.parse(url)

console.log(request?.getParams().id) // 42
console.log(request?.getSearchParams().tab) // posts
```
