---
description: "See the steps of a Reminist search and why a path reaches one route and not another."
---

# A search, step by step

If a path reaches the wrong route, or none, `traceFind` shows which parts matched and where the search stopped. `traceAdd` adds a route and shows which of its parts already existed. Both return a list of steps.

In this example, the search enters `/users/me`, doesn't find `posts` there and goes back to `/users/:id/posts`:

```ts
import { Reminist } from 'reminist'
import { traceAdd, traceFind } from 'reminist/trace'

const router = new Reminist({ keys: ['GET'] })
traceAdd(router, 'GET', '/users/:id/posts')
traceAdd(router, 'GET', '/users/me/edit/:field')

const steps = traceFind(router, 'GET', '/users/me/posts')
console.log(steps.some((step) => step.kind === 'backtrack')) // true
```

`traceFind` reaches the same route as `find`, and its `params` are in the last step. It's slower, so don't use it to answer requests. `reminist/trace` is experimental: the steps may change in any 2.x version.

## Steps of `traceFind` {#find}

| `kind` | What happened |
| --- | --- |
| `split` | the path was split into parts |
| `static-index-hit` | the path is the same as a route without parameters |
| `match-static` | a part of the path is the same as a fixed text of the route |
| `match-dynamic` | a parameter, such as `:id`, got one part of the path |
| `capture-rest` | a parameter, such as `*`, got the rest of the path |
| `dead-end` | no route continues from here, but there's still another option to try |
| `backtrack` | the search went back to try the parameter instead of the fixed text |
| `endpoint` | the route was found; `params` has the values |
| `fail` | no route answers the path |

## Steps of `traceAdd` {#add}

| `kind` | What happened |
| --- | --- |
| `split` | the route was split into parts |
| `reuse` | another route with parameters already had this part |
| `create` | no other route with parameters had this part |
| `static-index-store` | the route has no parameters and was stored whole |
| `endpoint` | the route ends here |
| `conflict` | the route was refused; `message` says which parameter was already there |

If the route is [written in a way `add` doesn't accept](/guide/routes#routes-that-are-refused), there are no steps: `traceAdd` throws the same error as `add`.
