<div align="center">

# Reminist

<p>
  <strong>Add your routes. Find the one that answers each request.</strong>
  <br>
  <sub>A fast router for JavaScript and TypeScript, with no dependencies.</sub>
</p>

<p>
  <a href="https://asterflow.github.io/Reminist/guide/start"><strong>Get started</strong></a> ·
  <a href="https://asterflow.github.io/Reminist/playground"><strong>Playground</strong></a> ·
  <a href="https://asterflow.github.io/Reminist/reference/api"><strong>API</strong></a> ·
  <a href="https://asterflow.github.io/Reminist/pt-BR/"><strong>Português</strong></a>
</p>

<a href="https://www.npmjs.com/package/reminist"><img src="https://img.shields.io/npm/v/reminist?style=for-the-badge&amp;labelColor=0b1236&amp;color=1438f5&amp;logo=npm&amp;logoColor=ffffff" alt="npm version"></a> <a href="https://github.com/AsterFlow/Reminist/blob/main/LICENSE.md"><img src="https://img.shields.io/npm/l/reminist?style=for-the-badge&amp;labelColor=0b1236&amp;color=1438f5" alt="License"></a> <a href="https://bundlejs.com/?q=reminist"><img src="https://img.shields.io/bundlejs/size/reminist?style=for-the-badge&amp;labelColor=0b1236&amp;color=1438f5" alt="Bundle size"></a>

</div>

---

## 📦 Install and find

```sh
npm install reminist
```

```ts
import { Reminist } from 'reminist'

const router = new Reminist({ keys: ['GET', 'POST'] })
  .add('GET', '/users/:id', 'profile')
  .add('POST', '/users', 'new user')

const { node, params } = router.find('GET', '/users/42')

node?.store // "profile"
params.id // "42"
```

The third argument of `add` can be anything, such as the function that answers the request. TypeScript knows its type and the names in `params`.

It runs on Node 20 or later, Bun, Deno and browsers.

## ⚡ Speed

Nanoseconds to find one route among 30, with every kind of route mixed. Lower is better.

| Router | Node 26 | Bun 1.4 |
| --- | ---: | ---: |
| **Reminist, `match`** | **92** | **75** |
| **Reminist, `find`** | **111** | **88** |
| Memoirist | 123 | 92 |
| Medley | 136 | 110 |
| find-my-way | 155 | 166 |
| Radix-Way | 261 | 137 |
| Rou3 | 516 | 401 |
| Hono | 597 | 549 |
| Trouter | 660 | 542 |

`match` only finds the route. The other routers also read the values in the path, so compare them with `find`. For some kinds of route, [another router is faster](https://asterflow.github.io/Reminist/project/performance#where-another-is-faster).

## 🧭 What it does not do

Reminist does not read the query or turn `"42"` into a number. For that, [use it with url-ast](https://asterflow.github.io/Reminist/guide/server#url-ast). It is not a server either: you call it from [the one you already use](https://asterflow.github.io/Reminist/guide/server).

## 📖 Documentation

The site is in [English](https://asterflow.github.io/Reminist/) and [Brazilian Portuguese](https://asterflow.github.io/Reminist/pt-BR/).

- [Get started](https://asterflow.github.io/Reminist/guide/start)
- [Guide on one page](https://github.com/AsterFlow/Reminist/blob/main/GUIDE.md), also in the package, for people and AI agents
- [How to write a route](https://asterflow.github.io/Reminist/guide/routes)
- [Which route wins](https://asterflow.github.io/Reminist/guide/search)
- [Playground](https://asterflow.github.io/Reminist/playground), which draws the tree of your routes
- [Move from 1 to 2](https://asterflow.github.io/Reminist/project/upgrade)

[CHANGELOG.md](https://github.com/AsterFlow/Reminist/blob/main/CHANGELOG.md) lists the changes of each version.

## 📄 License

[MIT](https://github.com/AsterFlow/Reminist/blob/main/LICENSE.md)
