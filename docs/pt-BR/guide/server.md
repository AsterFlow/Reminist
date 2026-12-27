---
description: "Como usar o Reminist no Bun ou no Deno, e como ler números e a query com a url-ast."
---

# Reminist em um servidor

Guarde em cada rota a função que responde às requisições dela. Quando chega uma requisição, `find` traz a função em `node.store` e os valores do caminho em `params`:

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

`serve` recebe uma `Request` e devolve uma `Response`, objetos padrão da web. O Bun e o Deno chamam uma função assim a cada requisição:

::: code-group

```js [Bun]
Bun.serve({ port: 3000, fetch: serve })
```

```js [Deno]
Deno.serve({ port: 3000 }, serve)
```

:::

## Cuidado com os valores que vêm de fora {#values-that-come-from-outside}

Quem faz a requisição escreve o que quiser no caminho, e o Reminist entrega o valor sem conferir nem alterar. Confira antes de usar, principalmente nomes de arquivo. Na rota `/files/*`, se alguém pede `/files/..%2fsecret`, o valor é `..%2fsecret`. Depois de `decodeURIComponent`, ele vira `../secret`, um arquivo fora da pasta.

## Números e query com a url-ast {#url-ast}

Com `find`, todo valor chega como texto, e a query (a parte da URL depois do `?`) não é lida. Se você quer `id` como número e `tab` da query, use a [url-ast](https://asterflow.github.io/url-ast/pt-BR/), uma biblioteca que lê valores de URLs. Guarde na rota um `Template` da url-ast, que diz quais valores ler e de que tipo. `match` acha a rota, e o template lê os valores:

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
