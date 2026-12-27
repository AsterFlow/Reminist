---
description: "Como o TypeScript descobre os tipos dos params e do store pelas rotas que você adiciona."
---

# Tipos dos params e do store

O TypeScript lê cada rota que você passa para `add`. Se o caminho está escrito no código e você erra um nome em `params`, o editor mostra o erro. E o que você guardou na rota volta em `node.store` com o mesmo tipo. Nos exemplos, passe o mouse sobre um nome para ver o tipo dele.

## Caminho escrito no código {#a-path-written-in-the-code}

Se o caminho é um texto fixo, o TypeScript sabe qual rota responde. Aqui, `params` só tem `team` e `path`, e `store.page` é uma `string`:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/teams/:team/files/[...path]', { page: 'file' })

const { node, params } = router.find('GET', '/teams/design/files/logo.svg')

console.log(params.team, params.path) // design logo.svg
console.log(node?.store.page) // file
```

## Caminho que vem de uma requisição {#a-path-that-arrives-in-a-request}

O caminho de uma requisição é uma `string` qualquer, e o TypeScript não tem como saber qual rota responde. Por isso, `params` aceita qualquer nome, e `node.store` pode ser o que você guardou em qualquer rota de `GET`. Aqui, todas guardam funções com os mesmos parâmetros, então você chama `node.store` sem conferir qual delas veio:

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET'] })
  .add('GET', '/users/:id', (id: string) => `user ${id}`)
  .add('GET', '/posts/:id', (id: string) => `post ${id}`)

function answer(path: string) {
  const { node, params } = router.find('GET', path)
  return node ? node.store(params.id ?? '') : 'not found'
}

console.log(answer('/posts/7')) // post 7
```

## Só o tipo dos params, sem um roteador {#only-the-values-of-a-route}

Se a função que usa os `params` fica em outro arquivo, passe o texto da rota para `ExtractParams` e use o tipo que ele dá:

```ts
import type { ExtractParams } from 'reminist'

type Params = ExtractParams<'/users/:id/posts/:post'>

const values: Params = { id: '42', post: '7' }
console.log(values.post) // 7
```

## Quando a rota nova não aparece no tipo {#keep}

Se você escreve só `router.add(...)`, sem guardar o resultado, `find` acha a rota nova, mas o TypeScript não sabe que ela existe. Ele não muda o tipo de uma variável que já foi criada. Encadeie as chamadas, como nos exemplos acima, ou guarde em uma variável o que o último `add` devolve. Se o tipo não tiver nenhuma rota, `node.store` é `unknown`.
