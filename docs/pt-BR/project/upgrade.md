---
description: "O que muda do Reminist 1 para o 2: as rotas que agora dão erro, como escrever cada uma e as buscas que mudaram de resultado."
---

# Da versão 1 para a 2

Você chama `add`, `find` e os outros métodos como antes, mas a versão 2 recusa algumas rotas que a versão 1 aceitava. Cadastre as suas com a versão nova: se uma for recusada, o erro do `add` mostra a rota e diz como escrevê-la.

Isso vale para as cinco primeiras linhas da tabela. Das três últimas o `add` não avisa, então procure no seu código:

| Antes | Agora |
| --- | --- |
| `/files/:name` e `/files/*` juntas | dá erro: [use textos fixos diferentes](/pt-BR/guide/search#conflicts) |
| `/x/:id?` | `/x/[[id]]` |
| `/x/:path*` | `/x/[[...path]]` |
| `/files/*rest` | `/files/[...rest]` |
| dois parâmetros com o mesmo nome | um nome diferente para cada um |
| `[[id]]` aceitava várias partes do caminho | `[[id]]` aceita uma ou nenhuma; para várias, use `[[...id]]` |
| `/users//` respondia a `/users/:id` | não acha rota: o parâmetro precisa de um valor |
| `params.hasOwnProperty('id')` | `Object.hasOwn(params, 'id')` |

## Caminhos que agora acham uma rota {#paths-that-now-find-a-route}

Você tem `/users/:id` e `/users/admin/:section`, e alguém abre `/users/admin`. A versão 1 não achava nada. A versão 2 tenta o parâmetro quando o texto fixo não chega a uma rota, e acha `/users/:id`.

A barra no fim não conta mais nas rotas sem parâmetros: `/about/` acha `/about`.

## Quando nenhuma rota serve {#node}

O `node` é `null` e os `params` vêm vazios. Na versão 1, eles podiam ter valores mesmo sem rota. Se o seu código só olha os `params`, passe a olhar o `node`.

## Se o seu código lê a árvore {#nodes}

Se você não chama `getRoot`, pule esta parte. Em cada nó, `dynamicChild`, `catchAllChild`, `optionalCatchAllChild` e `wildcardChild` viraram um só: `parameterChild`. O `type` dele diz o tipo de parâmetro.

O [guia completo](https://github.com/AsterFlow/Reminist/blob/main/MIGRATION.md), em inglês, tem o código destas mudanças e o que mudou nos tipos do TypeScript.
