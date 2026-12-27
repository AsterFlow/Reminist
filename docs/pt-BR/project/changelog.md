---
description: "Tudo o que mudou em cada versão do Reminist, da 1.0.0 até a mais recente."
---

# Histórico de versões

Tudo o que mudou em cada versão, da mais nova para a mais antiga. Os números seguem o [Versionamento Semântico](https://semver.org/lang/pt-BR/). Os tempos estão em nanossegundos (ns) e foram medidos na mesma máquina, então só compare uns com os outros.

## 2.1.1

*27 de dezembro de 2026.* O README ficou mais curto: um exemplo, a tabela de velocidade e links para o site. O código é o mesmo da 2.1.0.

## 2.1.0

*27 de dezembro de 2026.* Seu código da 2.0.0 continua funcionando, e toda busca dá o mesmo resultado. As buscas estão mais rápidas, e há um método novo.

### Novidades

- **`match(key, url)`** acha a rota sem ler os valores e aceita a URL com a query, como `/users/42?tab=posts`. Use quando outra biblioteca, como a url-ast, lê os valores. Com dois parâmetros e query, a requisição completa cai de 589 para 489 ns no Node e de 436 para 358 no Bun. Só a busca leva 98 ns no Node e 89 no Bun, enquanto cortar a query e chamar `find` leva 184 e 135.
- **`GUIDE.md`**, dentro do pacote, explica a biblioteca em uma página, para pessoas e agentes de IA. O site também tem as páginas em Markdown, listadas no [llms.txt](https://asterflow.github.io/Reminist/llms.txt).

### Mudanças

- **As buscas estão mais rápidas.** Rotas que começam com as mesmas letras agora dividem essas letras, e a busca para na primeira que nenhuma rota tem. Com 30 rotas e um caminho novo a cada vez, na 2.0.0 e na 2.1.0:

  | Busca | Node | Bun |
  |---|---:|---:|
  | Rota sem parâmetros | 50 → 45 | 51 → 41 |
  | Um parâmetro | 307 → 113 | 274 → 93 |
  | Vários parâmetros | 434 → 193 | 358 → 149 |
  | Resto do caminho (`*`) | 266 → 55 | 210 → 47 |
  | Nenhuma rota | 319 → 72 | 305 → 68 |

  Com 881 rotas, as buscas que leem valores levam de 36 a 80% menos tempo.
- **Duas coisas ficaram mais lentas.** Uma rota sem parâmetros demora mais quando há muitas rotas (54 → 61 ns no Node com 881) ou quando o mesmo texto é buscado de novo. `add` e `delete` levam de 1 a 3 µs por rota.
- O código-fonte não usa mais `any` nem asserções de não nulo, e um teste garante que continue assim.

### Correções

- Uma rota com milhares de partes fazia `find` lançar `Maximum call stack size exceeded`.
- No TypeScript, `/users/:id` aceitava caminhos como `/users/1/2/3` e `/users/1//`, embora `find` não ache rota para eles.

## 2.0.0

*2 de dezembro de 2026.* Esta versão quebra parte do código da 1.x. Em [Da versão 1 para a 2](/pt-BR/project/upgrade) você vê o que mudar.

### O que quebra

- **Só cabe um tipo de parâmetro em cada lugar do caminho.** `add` agora recusa `/files/:name` junto com `/files/*`, mostra as duas rotas e diz como corrigir. A 1.0.8 aceitava as duas e depois não achava nada para `/files/a/b`.
- **`add` recusa rotas que nunca funcionariam**, e a mensagem mostra a correção:
  - qualquer coisa depois de `*`, `[...path]` ou `[[...path]]`;
  - um parâmetro mal escrito, como `/files/[id`, `/x/:` ou `/files/*rest`;
  - a sintaxe de outros roteadores, como `:id?`, `:path*` e `:id(\d+)`;
  - o mesmo nome duas vezes, como `/o/:id/i/:id`, que devolvia só um dos valores;
  - uma parte vazia, como em `/a//b`.
- **`[[name]]` pega uma parte do caminho ou nenhuma.** Antes pegava quantas houvesse, como `[[...name]]`. Agora também precisa vir no fim. Com `/u/[[id]]`, o caminho `/u/a/b` não acha rota.
- **Um parâmetro nunca fica vazio.** `/users//` não acha mais `/users/:id`. O valor de `[...path]` também nunca começa com `/`: antes, `/docs//etc/passwd` dava `/etc/passwd`, que o `path.resolve` lê como caminho absoluto.
- **Sem rota, `params` vem vazio.** A 1.0.8 devolvia `{ id: '4' }` mesmo quando `node` era `null`. `params` também não tem protótipo.
- **`ExtractParams` só tem os parâmetros da rota.** Ler um nome que a rota não tem é erro de tipo.
- **O tipo do store é de cada chave.** A mesma rota em `GET` e `POST` misturava os dois tipos: compilava e depois falhava ao rodar. Se você escreve o `Context` do `Reminist` à mão, ele agora é um registro de `CHAVE /rota` para o store.
- **`Node` tem um só `parameterChild`**, no lugar de `dynamicChild`, `catchAllChild`, `optionalCatchAllChild`, `wildcardChild` e `dynamicChildCount`. `Node.paramNames` lista os parâmetros da raiz até aquele nó.
- **`NullProtoObj` não é mais exportado.** Era uma peça interna.

### Segurança

- **`find` não guarda mais na memória cada caminho pedido.** Qualquer pessoa podia encher a memória de um servidor pedindo caminhos que não existem: depois de 500 mil, a 1.0.8 ocupava 61 MB. Agora não ocupa nada. Em troca, buscar o mesmo caminho de novo deixou de ser mais barato, como mostra a tabela abaixo.
- `find`, `has` e `delete` não criam mais nada para uma chave que nunca viram.

### Correções

- **A busca volta quando o texto fixo não leva a lugar nenhum.** Com `/users/:id` e `/users/admin/:section`, a 1.0.8 não achava nada para `/users/admin`.
- `[id]` tem os mesmos tipos de `:id`, e todos os parâmetros de uma rota têm tipo, mesmo quando ela termina em `*` ou `[...path]`.
- `[[id]]` entrega o valor com o nome `id`. O nome saía como `]`.
- Uma barra no fim é ignorada em toda rota e todo caminho. `/about/` acha `/about`, e `add('/u/:id/')` substitui `/u/:id`.
- O pacote instala ao lado de qualquer versão do TypeScript, ou sem ele. Com a 1.0.8, o npm parava com `ERESOLVE` em um projeto com TypeScript 6.
- Projetos CommonJS com `module: node16` conseguem importar o pacote. Antes, falhavam com TS1479.

### Novidades

- **`reminist/trace`** traz `traceAdd` e `traceFind`, que devolvem cada passo de um cadastro ou de uma busca. É experimental.
- Este histórico e o guia de migração. Os testes rodam os exemplos do guia.

### Mudanças

- Versões como `beta` e `rc` vão para uma tag própria no npm, e `latest` só muda em um lançamento final.
- O benchmark também mede buscas com um caminho diferente a cada chamada.

### Tempos

| Busca | 1.0.8 | 2.0.0 |
| :--- | ---: | ---: |
| Um parâmetro, caminho novo a cada vez | 1122 ns | 488 ns |
| Resto do caminho (`*`), caminho novo a cada vez | 1569 ns | 412 ns |
| Nenhuma rota, caminho novo a cada vez | 1226 ns | 346 ns |
| Um parâmetro, o mesmo caminho de novo | 66 ns | 177 ns |
| Nenhuma rota, o mesmo caminho de novo | 39 ns | 70 ns |
| Rota sem parâmetros | 12 ns | 2 ns |

Criar um roteador e adicionar 15 rotas passou de cerca de 2 para 5 µs, porque cada rota agora é conferida.

## 1.0.8

*19 de março de 2026.* O código é o mesmo da 1.0.7. O pacote deixou de levar o benchmark e as configurações do GitHub.

## 1.0.7

*19 de março de 2026.*

- **`add` devolve o roteador**, então dá para encadear as chamadas, e o TypeScript aprende com elas o store e os parâmetros de cada rota.
- **`Reminist.create().withData()` deixou de existir.** Crie o roteador com `new Reminist({ keys })`.
- **`getRoutes`** lista as rotas, de uma chave ou de todas.
- **`delete` devolve o roteador**, e não mais `true` ou `false`, e agora também remove rotas com parâmetros. Antes, elas continuavam lá.
- Um roteador criado sem `keys` perdia as rotas com parâmetros.
- As propriedades de `Node` mudaram de nome: `static`, `dynamic`, `catchAll`, `optionalCatchAll` e `wildcard` viraram `staticChildren`, `dynamicChild`, `catchAllChild`, `optionalCatchAllChild` e `wildcardChild`.
- O primeiro benchmark publicado, um README novo e a explicação de cada método no editor.

## 1.0.6

*31 de outubro de 2025.*

- **`/users/:id` e `/users/:id/posts` funcionam juntas.** A segunda apagava a primeira.
- `add` lança um erro quando duas rotas usam nomes diferentes no mesmo lugar, como `/users/:id` e `/users/:name/posts`.
- O repositório foi para a organização AsterFlow.

## 1.0.5

*12 de junho de 2025.* `node.store` tem o tipo da rota que você buscou. Na 1.0.4, tinha os tipos de todas.

## 1.0.4

*12 de junho de 2025.* `withData` recebe a lista de rotas e o tipo do store de cada uma, e o editor passa a sugerir os caminhos.

## 1.0.3

*27 de maio de 2025.*

- O TypeScript encontra os tipos do pacote. O endereço deles apontava para um arquivo que não existia.
- Os filhos de um `Node` ficaram públicos: `static`, `dynamic`, `catchAll`, `optionalCatchAll` e `wildcard`.
- Buscas mais rápidas, e o `rou3` entrou no benchmark.

## 1.0.2

*27 de maio de 2025.* `keys` virou opcional, e a busca para mais cedo quando nenhum parâmetro serviria.

## 1.0.1

*26 de maio de 2025.* Links do README e informações do pacote no npm.

## 1.0.0

*26 de maio de 2025.* A primeira versão. O roteador saiu do AsterFlow para um pacote próprio, com texto fixo, `:id`, `[id]`, `[...path]`, `[[...path]]` e `*`.
