---
description: "Quanto tempo leva uma busca no Reminist e em outros sete roteadores, no Bun e no Node, e quando outro roteador é mais rápido."
---

# Desempenho

No teste com 30 rotas de todos os tipos, um `find` leva 88 ns (bilionésimos de segundo) no Bun e 111 ns no Node. Nenhum outro roteador que medimos ficou abaixo disso. O Memoirist chega perto, com 92 e 123 ns, e o Hono leva 549 e 597.

Nos gráficos, quanto menor a barra, mais rápida a busca.

::: warning Para comparar com os outros, olhe o `find`
O `find` lê os `params`, os valores do caminho, como todos os outros roteadores. O `match` só devolve a rota, e o tempo dele só interessa se [outra biblioteca for ler os valores](/pt-BR/guide/server#url-ast).
:::

<Results />

## Onde outro roteador é mais rápido {#where-another-is-faster}

- Em uma rota sem parâmetros, no Bun, o Radix-Way leva 31 ns e o Rou3 leva 51. O `find` leva 53.
- Em uma rota que pega o resto do caminho, no Bun, o Memoirist leva 47 ns e o `find` leva 51.
- Quando nenhuma rota serve, no Bun, o Memoirist leva 57 ns e o `find` leva 63.
- Em uma rota com vários parâmetros, no Node, o Memoirist leva 193 ns e o `find` leva 196.

O `match` também nem sempre ganha do `find`. No Node, ele leva 61 ns contra 57 em uma rota sem parâmetros, e 75 contra 69 quando nenhuma rota serve.

Quando a diferença é de poucos nanossegundos, quem ganha pode mudar de uma medição para outra.

## O que cada roteador responde {#what-each-one-does}

As mesmas rotas podem dar respostas diferentes em outro roteador. Com as opções padrão, e as rotas adicionadas em qualquer ordem:

| Roteador | `/users/me` ganha de `/users/:id` | `/users/42/` acha `/users/:id` | Recusa `/users/:id` com `/users/:name` | Recusa `/files/:name` com `/files/*` |
| --- | --- | --- | --- | --- |
| Reminist | sim | sim | sim | sim |
| Memoirist | sim | não | não | não |
| Rou3 | sim | sim | não | não |
| Radix-Way | sim | não | não | não |
| find-my-way | sim | não | sim | não |
| Hono | não | não | não | não |
| Trouter | não | sim | não | não |
| @medley/router | sim | não | sim | não |

Se o texto fixo não leva a uma rota, todos eles tentam o parâmetro. Alguns têm opções que mudam as respostas desta tabela.

## Como medimos {#what-was-measured}

Todos os roteadores recebem as mesmas 30 rotas, e a medição só começa depois que cada um acha a rota certa de cada caminho. Cada busca usa um texto recém-criado, como acontece em um servidor, e o tempo de criar esse texto é descontado.

Cada número é a mediana de nove medições, cada uma em um processo novo. Medimos em um Intel Core i7-13620H. No seu computador os tempos vão ser outros, então só compare tempos da mesma máquina.

Parte da diferença vem de trabalho a mais: o Hono também prepara middlewares, e o find-my-way decodifica `%20` nos valores.

| Roteador | O que é |
| --- | --- |
| [Memoirist](https://github.com/SaltyAom/memoirist) | o roteador do Elysia |
| [Rou3](https://github.com/h3js/rou3) | o roteador do Nitro e do H3 |
| [Radix-Way](https://www.npmjs.com/package/radix-way) | um roteador que guarda as rotas em uma árvore |
| [find-my-way](https://github.com/delvedor/find-my-way) | o roteador do Fastify |
| [Hono](https://hono.dev) | o roteador padrão do framework Hono |
| [Trouter](https://github.com/lukeed/trouter) | o roteador do Polka |
| [@medley/router](https://github.com/medleyjs/router) | o roteador do Medley |

## Para medir no seu computador {#run-it}

Com o Bun e o Node instalados, em uma cópia do [repositório](https://github.com/AsterFlow/Reminist):

```bash
bun run build
cd bench && bun install && node src/site.mjs
```
