---
description: "Instale o Reminist, cadastre suas rotas com add e use find para saber qual delas responde a uma requisição, com os valores do caminho."
---

# Instalação e primeira rota

Você cadastra a rota `/users/:id`, e alguém pede `/users/42`. O Reminist recebe esse caminho e devolve a rota, junto com o valor `id: "42"`.

## Instalação

::: code-group

```sh [npm]
npm install reminist
```

```sh [bun]
bun add reminist
```

```sh [pnpm]
pnpm add reminist
```

:::

O pacote não tem dependências, já vem com os tipos do TypeScript e funciona com `import` e com `require`.

## Sua primeira rota

Com `add`, você cadastra uma rota e guarda nela o que quiser. Depois, `find` devolve o que você guardou e os valores do caminho:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users', 'list')
  .add('GET', '/users/:id', 'profile')
  .add('POST', '/users', 'new user')

const { node, params } = router.find('GET', '/users/42')

console.log(node?.store) // profile
console.log(params.id) // 42
```

`node` é a rota encontrada, e `node.store` é o que você passou no terceiro argumento de `add`. Aqui é um texto, mas pode ser qualquer coisa, como a função que responde à requisição.

Em `keys` ficam os grupos de rotas. Em um servidor, são os métodos HTTP, e por isso `GET /users` e `POST /users` são duas rotas.

Os valores do caminho chegam em `params`, por nome e sempre como texto: o 42 do exemplo é `"42"`.

Guarde na variável o resultado de `add`, como no exemplo. É dele que o TypeScript tira [os parâmetros e o `store` de cada rota](/pt-BR/guide/types).

## Quando nenhuma rota serve

Um caminho sem rota não gera erro. Você recebe `node` como `null` e `params` vazio:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] }).add('GET', '/users/:id', 'profile')

const path: string = '/photos/7'
const { node } = router.find('GET', path)

console.log(node ? node.store : 'not found') // not found
```

## Para continuar

- [Como escrever uma rota](/pt-BR/guide/routes): parâmetros opcionais e parâmetros que pegam várias partes do caminho.
- [Reminist em um servidor](/pt-BR/guide/server): chame a função que você guardou na rota.
- [Playground](/pt-BR/playground): digite suas rotas e um caminho e veja qual delas responde.
