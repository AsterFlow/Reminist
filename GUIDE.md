# Reminist 2: guide

You add routes, each with your own data. Reminist finds the one that answers a request path and returns that data with the values of the path. It has no dependencies and works with any server.

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users/:id', 'profile')
  .add('GET', '/users/me', 'my profile')
  .add('POST', '/users', 'new user')

const { node, params } = router.find('GET', '/users/42')
console.log(node?.store) // profile
console.log(params.id) // 42
```

`keys` are usually HTTP methods, each with its own routes. The third argument of `add` is your data, such as a function. It comes back in `node.store`. If no route matches, `node` is `null`.

## How to write a route

| To accept | Write | Do not write |
| --- | --- | --- |
| a value | `/users/:id` or `/users/[id]` | `/users/{id}`, `/users/:id.number` |
| an optional value | `/docs/[[page]]` | `/docs/:page?` |
| the rest of the path | `/files/[...path]` or `/files/*` | `/files/*path`, `/files/:path*` |
| the rest, or nothing | `/help/[[...path]]` | `/help/:path*` |

A segment is the text between two slashes, and a parameter always takes a whole one. `add` accepts `/files/v:id` and `/users/{id}` without an error, but as fixed text, so they give no value. `[[page]]` and the forms that take the rest must be the last segment.

## What to watch for

- Chain the calls to `add` or keep what it returns. Only the returned router has the types of the new route.
- Take the query off before `find`: `/users/42?tab=posts` gives `id: "42?tab=posts"`. `match` accepts the query.
- Values are text, exactly as they came: `42` is `"42"`, `%20` is not decoded and `..` is not resolved. Check a value before you use it in a file name.
- If an optional value is missing, you get `""`. `[...path]` needs at least one segment, so `/files` does not find `/files/[...path]`.
- `/users/me` beats `/users/:id`, in any order: fixed text comes before a parameter. Upper and lower case are different. One slash at the end does not count.
- `add` throws if two routes would answer the same requests. With `/users/:id` and `/users/:name`, use one name. With `/files/:name` and `/files/*`, start each route with a different fixed text.

## Numbers and the query, with url-ast

Reminist gives every value as text. To get numbers and read the query, use [url-ast](https://github.com/AsterFlow/url-ast), a library that reads values from URLs. Store a url-ast `Template` in the route and search with `match(key, url)`. It returns only the node, or `null`, and does not read the values:

```ts
import { Reminist } from 'reminist'
import { Template } from 'url-ast'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/users/:id', new Template('/users/:id.number?~tab'))

const url = '/users/42?tab=posts'
const request = router.match('GET', url)?.store.parse(url)
console.log(request?.getParams().id) // 42
```

## In a server

Store a function in each route, then call it with the request and the values:

```js
const { pathname } = new URL(request.url)
const { node, params } = router.find(request.method, pathname)
if (!node) return new Response('Not found', { status: 404 })
return node.store(request, params)
```

## Other methods

`has(key, path)` returns `true` if a route answers, `delete(key, route)` removes a route and `getRoutes(key)` lists them. If a search does not give the route you expected, `traceFind(router, key, path)` from `reminist/trace` returns each step it took.

The index of all the pages: https://asterflow.github.io/Reminist/llms.txt
