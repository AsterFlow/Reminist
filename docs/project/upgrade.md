---
description: "What changes from Reminist 1 to 2: the routes that now throw an error, how to write each one, and the searches that give a different result."
---

# From version 1 to 2

You call `add`, `find` and the other methods as before, but version 2 refuses some routes that version 1 accepted. Add yours with the new version: if one is refused, the error from `add` shows the route and says how to write it.

That covers the first five lines of the table. `add` says nothing about the last three, so look for them in your code:

| Before | Now |
| --- | --- |
| `/files/:name` and `/files/*` together | throws: [use different fixed texts](/guide/search#conflicts) |
| `/x/:id?` | `/x/[[id]]` |
| `/x/:path*` | `/x/[[...path]]` |
| `/files/*rest` | `/files/[...rest]` |
| two parameters with the same name | a different name for each one |
| `[[id]]` accepted many parts of the path | `[[id]]` accepts one or none; for many, use `[[...id]]` |
| `/users//` answered `/users/:id` | no route: the parameter needs a value |
| `params.hasOwnProperty('id')` | `Object.hasOwn(params, 'id')` |

## Paths that now find a route {#paths-that-now-find-a-route}

You have `/users/:id` and `/users/admin/:section`, and someone opens `/users/admin`. Version 1 found nothing. Version 2 tries the parameter when the fixed text doesn't lead to a route, and finds `/users/:id`.

The slash at the end no longer counts in routes without parameters: `/about/` finds `/about`.

## When no route matches {#node}

`node` is `null` and `params` is empty. In version 1, `params` could have values even without a route. If your code only looks at `params`, make it look at `node`.

## If your code reads the tree {#nodes}

If you don't call `getRoot`, skip this part. In each node, `dynamicChild`, `catchAllChild`, `optionalCatchAllChild` and `wildcardChild` became a single one: `parameterChild`. Its `type` says the kind of parameter.

The [full guide](https://github.com/AsterFlow/Reminist/blob/main/MIGRATION.md) has the changes in the TypeScript types, and code for the changes on this page.
