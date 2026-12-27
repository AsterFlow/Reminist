---
description: "O que acontece quando duas rotas aceitam o mesmo caminho, como /users/me e /users/:id, e quais rotas não podem ficar juntas."
---

# Qual rota vence

O caminho `/users/me` serve para duas rotas: `/users/me` e `/users/:id`, já que o parâmetro `:id` aceita qualquer texto. Vence a que tem texto fixo, e a ordem em que você cadastra não importa.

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

Na última busca, nenhuma rota começa com `/users/me` e continua com `/posts`. Então o Reminist tenta o parâmetro e encontra `/users/:id/posts`, com `me` como valor de `id`.

No [playground](/pt-BR/playground), você testa isso com as suas rotas.

## Rotas que não podem ficar juntas {#conflicts}

Se você cadastrar `/users/:id` e depois `/users/:name`, `add` lança um erro. As duas aceitariam os mesmos caminhos. Por isso, quando duas rotas começam igual e têm um parâmetro no mesmo lugar, ele precisa ser o mesmo nas duas:

| Rotas | O que acontece |
| --- | --- |
| `/files/latest` e `/files/:name` | aceitas: `latest` é texto fixo |
| `/users/:id` e `/users/:id/posts` | aceitas: as duas usam `:id` |
| `/users/:id` e `/users/:name` | a segunda é recusada: `:id` e `:name` estão no mesmo lugar |
| `/files/:name` e `/files/*` | a segunda é recusada: as duas aceitam `/files/a` |

Se você precisa dos dois parâmetros, coloque um texto fixo diferente antes de cada um:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/files/by-name/:name', 'one file')
  .add('GET', '/files/tree/*', 'a folder')

console.log(router.find('GET', '/files/by-name/report.pdf').node?.store) // one file
console.log(router.find('GET', '/files/tree/2026/report.pdf').node?.store) // a folder
```
