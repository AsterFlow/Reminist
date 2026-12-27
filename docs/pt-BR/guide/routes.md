---
description: "Como escrever cada tipo de rota no Reminist, quais caminhos ela aceita e quais rotas add recusa."
---

# Como escrever uma rota

Em `/users/:id`, `/users` é texto fixo e `:id` é um parâmetro: qualquer texto pode aparecer no lugar dele. Se alguém pede `/users/42`, você recebe o `42` em `params`.

## O que cada rota aceita {#kinds-of-parameter}

| Rota | Aceita | Valores em `params` |
| --- | --- | --- |
| `/users/me` | só `/users/me` | nenhum |
| `/users/:id` | `/users/42` | `id: "42"` |
| `/docs/[[page]]` | `/docs` e `/docs/install` | `page: ""` ou `"install"` |
| `/files/[...path]` | `/files/a` e `/files/a/b` | `path: "a/b"` |
| `/help/[[...path]]` | `/help` e `/help/a/b` | `path: ""` ou `"a/b"` |
| `/static/*` | `/static/css/app.css` | `"*": "css/app.css"` |

Uma parte do caminho é o texto entre duas barras. `:id` pega exatamente uma, e `[[page]]` pega uma ou nenhuma.

As três últimas rotas da tabela pegam várias partes de uma vez. `/files/[...path]` e `/static/*` precisam de pelo menos uma parte, e `/help/[[...path]]` também funciona sem nenhuma.

`[id]` é o mesmo que `:id`. Só não misture os dois: se você já tem `/users/:id`, escreva `/users/:id/posts`, e não `/users/[id]/posts`.

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/docs/[[page]]', 'docs')
  .add('GET', '/files/[...path]', 'files')

console.log(router.find('GET', '/docs').params.page === '') // true
console.log(router.find('GET', '/docs/install').params.page) // install
console.log(router.find('GET', '/files/2026/report.pdf').params.path) // 2026/report.pdf
```

## Barra no fim, maiúsculas e query {#how-the-path-is-read}

Uma barra a mais no fim não atrapalha: `/users/42/` e `/users/42` encontram a mesma rota. Já maiúsculas fazem diferença, e `/Users` não encontra `/users`.

Tire a query, a parte que começa em `?`, antes de chamar `find`. Se você passar `/users/42?tab=posts`, o `id` vira `42?tab=posts`. [`match`](/pt-BR/reference/api#match) aceita o caminho com a query, mas devolve só a rota, sem `params`.

Os valores chegam como estavam na URL. Um espaço vem como `%20` e continua assim em `params`: use `decodeURIComponent` para ter o espaço de volta.

E `:id` nunca fica vazio: `/users//` não encontra `/users/:id`.

## Rotas que `add` recusa {#routes-that-are-refused}

Quando o Reminist não aceita o jeito que você escreveu a rota, `add` lança um erro, e a mensagem diz o que mudar:

| Se você escreveu | Troque por |
| --- | --- |
| `/static/*/raw` | `/static/*`, porque nada pode vir depois do `*` |
| `/users/:id?` | `/users/[[id]]` |
| `/files/:path*` | `/files/[[...path]]` |
| `/orders/:id/items/:id` | `/orders/:order/items/:item`, porque os nomes não podem se repetir |
| `/users//edit` | `/users/edit` |

Também dá erro quando a rota conflita com outra já cadastrada, como `/users/:name` depois de `/users/:id`. Veja [Qual rota vence](/pt-BR/guide/search#conflicts).
