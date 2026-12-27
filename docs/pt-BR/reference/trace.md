---
description: "Veja os passos de uma busca do Reminist e por que um caminho chega a uma rota e não a outra."
---

# Passo a passo de uma busca

Se um caminho chega à rota errada, ou a nenhuma, `traceFind` mostra quais partes combinaram e onde a busca parou. Já `traceAdd` adiciona uma rota e mostra quais partes dela já existiam. Os dois devolvem uma lista de passos.

Neste exemplo, a busca entra em `/users/me`, não acha `posts` ali e volta para `/users/:id/posts`:

```ts
import { Reminist } from 'reminist'
import { traceAdd, traceFind } from 'reminist/trace'

const router = new Reminist({ keys: ['GET'] })
traceAdd(router, 'GET', '/users/:id/posts')
traceAdd(router, 'GET', '/users/me/edit/:field')

const steps = traceFind(router, 'GET', '/users/me/posts')
console.log(steps.some((step) => step.kind === 'backtrack')) // true
```

`traceFind` chega à mesma rota que `find`, e os `params` dela estão no último passo. Ele é mais lento, então não o use para responder requisições. `reminist/trace` é experimental: os passos podem mudar em qualquer versão 2.x.

## Passos de `traceFind` {#find}

| `kind` | O que aconteceu |
| --- | --- |
| `split` | o caminho foi dividido em partes |
| `static-index-hit` | o caminho é igual a uma rota sem parâmetros |
| `match-static` | uma parte do caminho é igual a um texto fixo da rota |
| `match-dynamic` | um parâmetro, como `:id`, recebeu uma parte do caminho |
| `capture-rest` | um parâmetro, como `*`, recebeu o resto do caminho |
| `dead-end` | nenhuma rota continua daqui, mas ainda há outra opção para tentar |
| `backtrack` | a busca voltou para tentar o parâmetro no lugar do texto fixo |
| `endpoint` | a rota foi encontrada; `params` tem os valores |
| `fail` | nenhuma rota responde ao caminho |

## Passos de `traceAdd` {#add}

| `kind` | O que aconteceu |
| --- | --- |
| `split` | a rota foi dividida em partes |
| `reuse` | outra rota com parâmetros já tinha essa parte |
| `create` | nenhuma outra rota com parâmetros tinha essa parte |
| `static-index-store` | a rota não tem parâmetros e foi guardada inteira |
| `endpoint` | a rota termina aqui |
| `conflict` | a rota foi recusada; `message` diz qual parâmetro já estava ali |

Se a rota está [escrita de um jeito que o `add` não aceita](/pt-BR/guide/routes#routes-that-are-refused), não há passos: `traceAdd` lança o mesmo erro que `add`.
