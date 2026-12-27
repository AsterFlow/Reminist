---
description: "How to write each kind of Reminist route, which paths it accepts and which routes add refuses."
---

# How to write a route

In `/users/:id`, `/users` is fixed text and `:id` is a parameter: any text can appear in its place. If someone asks for `/users/42`, you get the `42` in `params`.

## What each route accepts {#kinds-of-parameter}

| Route | Accepts | Values in `params` |
| --- | --- | --- |
| `/users/me` | only `/users/me` | none |
| `/users/:id` | `/users/42` | `id: "42"` |
| `/docs/[[page]]` | `/docs` and `/docs/install` | `page: ""` or `"install"` |
| `/files/[...path]` | `/files/a` and `/files/a/b` | `path: "a/b"` |
| `/help/[[...path]]` | `/help` and `/help/a/b` | `path: ""` or `"a/b"` |
| `/static/*` | `/static/css/app.css` | `"*": "css/app.css"` |

A part of the path is the text between two slashes. `:id` takes exactly one, and `[[page]]` takes one or none.

The last three routes in the table take several parts at once. `/files/[...path]` and `/static/*` need at least one part, and `/help/[[...path]]` also works with none.

`[id]` means the same as `:id`. Just don't mix the two: if you already have `/users/:id`, write `/users/:id/posts`, not `/users/[id]/posts`.

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/docs/[[page]]', 'docs')
  .add('GET', '/files/[...path]', 'files')

console.log(router.find('GET', '/docs').params.page === '') // true
console.log(router.find('GET', '/docs/install').params.page) // install
console.log(router.find('GET', '/files/2026/report.pdf').params.path) // 2026/report.pdf
```

## Trailing slash, capital letters and query {#how-the-path-is-read}

An extra slash at the end does no harm: `/users/42/` and `/users/42` find the same route. Capital letters do matter, so `/Users` doesn't find `/users`.

Remove the query, the part from `?` on, before you call `find`. If you pass `/users/42?tab=posts`, the `id` becomes `42?tab=posts`. [`match`](/reference/api#match) accepts the path with its query, but it gives you only the route, without `params`.

Values arrive just as they were in the URL. A space comes in as `%20` and stays that way in `params`: use `decodeURIComponent` to get the space back.

And `:id` is never empty: `/users//` doesn't find `/users/:id`.

## Routes that `add` refuses {#routes-that-are-refused}

When Reminist doesn't accept the way you wrote a route, `add` throws an error, and the message says what to change:

| If you wrote | Change it to |
| --- | --- |
| `/static/*/raw` | `/static/*`, because nothing can come after the `*` |
| `/users/:id?` | `/users/[[id]]` |
| `/files/:path*` | `/files/[[...path]]` |
| `/orders/:id/items/:id` | `/orders/:order/items/:item`, because names can't repeat |
| `/users//edit` | `/users/edit` |

You also get an error when a route conflicts with one you already added, like `/users/:name` after `/users/:id`. See [Which route wins](/guide/search#conflicts).
