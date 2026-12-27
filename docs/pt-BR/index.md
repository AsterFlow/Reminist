---
layout: home
pageClass: sky-page
home:
  title: "O roteador que acha sua rota em nanossegundos"
  start: { text: "Começar", link: /pt-BR/guide/start }
  play: { text: "Abrir o playground", link: /pt-BR/playground }
  copy: "Copiar"
  copied: "Copiado"
  label: "Dez rotas de um site, a requisição que chegou e o tempo que a busca levou"
  measured: "em média, depois de {count} buscas no seu navegador"
  runtime: "Onde o código roda"
  faster: "mais rápido que o Hono"
  measure: "Tempo médio de uma busca entre 30 rotas, em nanossegundos. Menor é melhor."
  fair: "* O match só acha a rota. Os outros roteadores também leem os valores do caminho, então a comparação justa é com o find."
  more: { text: "Ver todos os testes", link: /pt-BR/project/performance }
---

<div class="bleed">
<Story />
</div>

## No seu código

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users/:id', 'profile')
  .add('GET', '/users/:id/posts', 'posts')
  .add('POST', '/users', 'new user')

const { node, params } = router.find('GET', '/users/42/posts')

console.log(node?.store) // posts
console.log(params.id) // 42
```

Aponte para um nome para ver o tipo dele.

## O que fica com você

- **O servidor.** O Reminist recebe um método e um caminho, e funciona com [qualquer servidor](/pt-BR/guide/server).
- **A query.** Passe só o caminho. Para ler `?tab=posts` com tipos, use a [url-ast](https://asterflow.github.io/url-ast/pt-BR/).
- **O que a rota faz.** Você guarda uma função, um objeto ou um texto e recebe a mesma coisa de volta.
