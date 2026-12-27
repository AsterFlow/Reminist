---
description: "How long one search takes in Reminist and in seven other routers, in Bun and Node, and when another router is faster."
---

# Performance

In the test with 30 routes of every kind, one `find` takes 88 ns (billionths of a second) in Bun and 111 ns in Node. No other router we measured got below that. Memoirist comes close, with 92 and 123 ns, and Hono takes 549 and 597.

In the charts, the shorter the bar, the faster the search.

::: warning To compare with the others, look at `find`
`find` reads `params`, the values of the path, like all the other routers. `match` only returns the route, and its time only matters if [another library will read the values](/guide/server#url-ast).
:::

<Results />

## Where another router is faster {#where-another-is-faster}

- On a route without parameters, in Bun, Radix-Way takes 31 ns and Rou3 takes 51. `find` takes 53.
- On a route that takes the rest of the path, in Bun, Memoirist takes 47 ns and `find` takes 51.
- When no route matches, in Bun, Memoirist takes 57 ns and `find` takes 63.
- On a route with several parameters, in Node, Memoirist takes 193 ns and `find` takes 196.

`match` doesn't always beat `find` either. In Node, it takes 61 ns against 57 on a route without parameters, and 75 against 69 when no route matches.

When the difference is a few nanoseconds, the winner can change from one run to the next.

## What each router answers {#what-each-one-does}

The same routes can give different answers in another router. With the default options, and the routes added in any order:

| Router | `/users/me` beats `/users/:id` | `/users/42/` finds `/users/:id` | Refuses `/users/:id` with `/users/:name` | Refuses `/files/:name` with `/files/*` |
| --- | --- | --- | --- | --- |
| Reminist | yes | yes | yes | yes |
| Memoirist | yes | no | no | no |
| Rou3 | yes | yes | no | no |
| Radix-Way | yes | no | no | no |
| find-my-way | yes | no | yes | no |
| Hono | no | no | no | no |
| Trouter | no | yes | no | no |
| @medley/router | yes | no | yes | no |

If the fixed text doesn't lead to a route, all of them try the parameter. Some have options that change the answers in this table.

## How we measured {#what-was-measured}

Every router gets the same 30 routes, and the clock only starts after each one finds the right route for every path. Each search uses a newly created string, as happens in a server, and the time to create that string is subtracted.

Each number is the median of nine runs, each in a new process. We measured on an Intel Core i7-13620H. You'll get different times on your computer, so only compare times from the same machine.

Part of the difference is extra work: Hono also prepares middlewares, and find-my-way decodes `%20` in the values.

| Router | What it is |
| --- | --- |
| [Memoirist](https://github.com/SaltyAom/memoirist) | the router of Elysia |
| [Rou3](https://github.com/h3js/rou3) | the router of Nitro and H3 |
| [Radix-Way](https://www.npmjs.com/package/radix-way) | a router that keeps the routes in a tree |
| [find-my-way](https://github.com/delvedor/find-my-way) | the router of Fastify |
| [Hono](https://hono.dev) | the default router of the Hono framework |
| [Trouter](https://github.com/lukeed/trouter) | the router of Polka |
| [@medley/router](https://github.com/medleyjs/router) | the router of Medley |

## Run it on your computer {#run-it}

With Bun and Node installed, in a copy of the [repository](https://github.com/AsterFlow/Reminist):

```bash
bun run build
cd bench && bun install && node src/site.mjs
```
