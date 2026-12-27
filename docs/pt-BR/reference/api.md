---
description: "O que cada método do Reminist recebe e devolve, e quando add lança um erro."
---

# API do roteador

A chave é o nome de um grupo de rotas, como `GET`. Cada busca olha só as rotas de uma chave.

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users/:id', 'profile')
  .add('POST', '/users', 'new user')

console.log(router.has('GET', '/users/42')) // true
console.log(router.getRoutes('GET')) // [ "/users/:id" ]

router.delete('GET', '/users/:id')
console.log(router.has('GET', '/users/42')) // false
```

| Método | O que faz |
| --- | --- |
| `new Reminist({ keys })` | cria um roteador com essas chaves |
| `add(key, route, store)` | adiciona uma rota e devolve o roteador, agora com o tipo da rota nova. O que você passa em `store` volta quando a rota é encontrada. Se a rota já existe, o `store` novo substitui o antigo |
| `find(key, path)` | acha a rota de um caminho e devolve `{ node, params }` |
| `match(key, url)` | acha a rota de um caminho, com ou sem query, e devolve só o `node` |
| `has(key, path)` | devolve `true` se alguma rota responde ao caminho |
| `delete(key, route)` | remove uma rota e devolve o roteador; escreva a rota como em `add`, `/users/:id`, e não `/users/42` |
| `getRoutes(key?)` | devolve a lista de rotas de uma chave; sem a chave, um objeto com uma lista para cada uma |
| `getRoot(key)` | devolve o primeiro nó da árvore em que o Reminist guarda as rotas de uma chave; as rotas sem parâmetros não ficam nela |

## O que `find` devolve {#find}

| Nome | Quando nenhuma rota responde | Quando uma rota responde |
| --- | --- | --- |
| `node` | `null` | o nó da rota |
| `node.store` | | o que você passou para `add` |
| `params` | um objeto vazio | os valores do caminho por nome, sempre como texto |

`params` não tem métodos, então `params.hasOwnProperty` não existe. Para saber se um nome está lá, use `Object.hasOwn(params, 'id')`.

## Só a rota, sem os valores: `match` {#match}

Use `match` quando você não precisa dos valores ou quando outra biblioteca cuida deles, como a [url-ast](/pt-BR/guide/server#url-ast). Ele devolve o `node`, ou `null` quando nenhuma rota responde. É mais rápido: no teste com 30 rotas de todos os tipos, no Bun, `match` leva 75 ns e `find` leva 88 ns.

`match` também aceita a query: `/users/42?tab=posts` acha `/users/:id`, enquanto `find` daria `42?tab=posts` como `id`. Já o `#` ele não remove. Os navegadores não enviam essa parte ao servidor, mas, se a sua URL tiver um, tire antes.

## Quando `add` lança um erro {#errors}

`add` lança um erro quando a rota está [escrita de um jeito que ele não aceita](/pt-BR/guide/routes#routes-that-are-refused) e quando ela [conflita com outra](/pt-BR/guide/search#conflicts). A rota recusada fica de fora, e as outras continuam funcionando. Já `find` não lança erro quando nenhuma rota responde: o `node` vem `null`.
