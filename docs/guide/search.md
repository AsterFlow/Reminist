---
description: "What happens when two routes accept the same path, like /users/me and /users/:id, and which routes can't be used together."
---

# Which route wins

The path `/users/me` fits two routes: `/users/me` and `/users/:id`, since the parameter `:id` accepts any text. The one with fixed text wins, and the order you add them in doesn't matter.

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/users/:id', 'profile')
  .add('GET', '/users/me', 'my profile')
  .add('GET', '/users/me/settings', 'settings')
  .add('GET', '/users/:id/posts', 'posts')

console.log(router.find('GET', '/users/me').node?.store) // my profile
console.log(router.find('GET', '/users/42').node?.store) // profile
console.log(router.find('GET', '/users/me/posts').node?.store) // posts
```

In the last search, no route starts with `/users/me` and goes on with `/posts`. So Reminist tries the parameter and finds `/users/:id/posts`, with `me` as the value of `id`.

In the [playground](/playground), you can try this with your own routes.

## Routes that can't be used together {#conflicts}

If you add `/users/:id` and then `/users/:name`, `add` throws an error. Both would accept the same paths. So when two routes start the same way and have a parameter in the same place, it has to be the same one in both:

| Routes | What happens |
| --- | --- |
| `/files/latest` and `/files/:name` | both work: `latest` is fixed text |
| `/users/:id` and `/users/:id/posts` | both work: both use `:id` |
| `/users/:id` and `/users/:name` | the second is refused: `:id` and `:name` are in the same place |
| `/files/:name` and `/files/*` | the second is refused: both accept `/files/a` |

If you need both parameters, put a different fixed text before each one:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/files/by-name/:name', 'one file')
  .add('GET', '/files/tree/*', 'a folder')

console.log(router.find('GET', '/files/by-name/report.pdf').node?.store) // one file
console.log(router.find('GET', '/files/tree/2026/report.pdf').node?.store) // a folder
```
