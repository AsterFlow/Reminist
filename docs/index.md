---
layout: home
pageClass: sky-page
home:
  title: "The router that finds your route in nanoseconds"
  start: { text: "Get started", link: /guide/start }
  play: { text: "Open the playground", link: /playground }
  copy: "Copy"
  copied: "Copied"
  label: "Ten routes of a site, the request that arrived and the time the search took"
  measured: "on average, after {count} searches in your browser"
  runtime: "Where the code runs"
  faster: "faster than Hono"
  measure: "Average time of one search among 30 routes, in nanoseconds. Lower is better."
  fair: "* match only finds the route. The other routers also read the values in the path, so the fair comparison is with find."
  more: { text: "See every benchmark", link: /project/performance }
---

<div class="bleed">
<Story />
</div>

## In your code

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users/:id', 'profile')
  .add('GET', '/users/:id/posts', 'posts')
  .add('POST', '/users', 'new user')

const { node, params } = router.find('GET', '/users/42/posts')

console.log(node?.store) // posts
console.log(params.id) // 42
```

Point at a name to see its type.

## What stays with you

- **The server.** Reminist receives a method and a path, and works with [any server](/guide/server).
- **The query.** Pass only the path. To read `?tab=posts` with types, use [url-ast](https://asterflow.github.io/url-ast/).
- **What a route does.** You store a function, an object or a text, and get the same thing back.
