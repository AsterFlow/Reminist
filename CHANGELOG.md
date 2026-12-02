# Changelog

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

Each entry of 2.0.0 states the requirement the software must meet, the quality characteristic of ISO/IEC 25010 it serves, and what was measured. Comparisons are with 1.0.8, the last 1.x release. Times are the best of seven rounds on Node 26.7, on one machine; compare them with each other, not with other machines. Code before and after is in [MIGRATION.md](https://github.com/AsterFlow/Reminist/blob/main/MIGRATION.md).

## 2.0.0

### Breaking

- **A dynamic route and a route that accepts anything cannot share a parent.**
  - Requirement: `add` refuses a second, different parameter segment under the same parent (`:name`, `[name]`, `[[name]]`, `[...path]`, `[[...path]]`, `*`), names both registered templates, says how to fix it and leaves the router unchanged.
  - Quality: functional correctness, and user error protection.
  - Measured: all 30 ordered pairs of the six forms are refused at three levels of the tree (90 cases in `test/add.test.ts`). 1.0.8 accepted `/files/:name` with `/files/*` and then found nothing for `/files/a/b`.
- **`Node` has one `parameterChild`**, in place of `dynamicChild`, `catchAllChild`, `optionalCatchAllChild`, `wildcardChild` and `dynamicChildCount`. `Node.paramNames` lists the parameters from the root to the node.
  - Requirement: a node cannot represent two competing parameter routes.
  - Quality: modifiability. The priority between kinds of parameters, which no lookup could reach, is gone from the code.
- **A miss has no parameters, and `params` never has a prototype.**
  - Requirement: `find` returns an empty `params` whenever `node` is null.
  - Quality: functional correctness. 1.0.8 returned `{ id: '4' }` with a null node for `/event/4/x`.
- **`ExtractParams` is exact.** Static segments no longer widen the result to `Record<string, string>`, so reading a parameter the route does not have is a type error.
  - Quality: user error protection.
- **`add` refuses templates that cannot work**: a segment after `*` or a catch-all, a malformed parameter (`/files/[id`, `/x/:`, `/files/*rest`), an optional marker or a pattern of another router (`:id?`, `:path*`, `:id(\d+)`), a repeated parameter name, and an empty segment.
  - Requirement: every template that `add` accepts can match a path, and `find` returns every parameter it declares.
  - Quality: user error protection. 1.0.8 accepted `/o/:id/i/:id` and returned one value.
  - Measured: 18 templates are refused with the correction, and the router is left unchanged (`test/templates.test.ts`).
- **`[[name]]` takes one segment or none.** 1.x read it as `[[...name]]`, which takes any number. It must be the last segment.
  - Requirement: Reminist and url-ast 5 read the same segments of a path for every template they share.
  - Quality: functional correctness. For `/u/[[id]]` and `/u/a/b`, the router gave `a/b` and url-ast gave `a`. The path has no match now.
  - Measured: `/`, `/u` and `/teams/:team` as parents, with zero, one and two segments (`test/dynamic.test.ts`), and the random test against a matcher that uses no tree.
- **A parameter never matches an empty segment.** `/users//` gives no match for `/users/:id`, and the value of a catch-all never starts with `/`.
  - Requirement: a captured value is text, except for an optional parameter with no segments.
  - Quality: functional correctness, and security: `/docs//etc/passwd` gave `/etc/passwd`, which `path.resolve` takes as absolute. url-ast 5 follows the same rule.
- **Stores are typed per key.** The type parameter `Context` of `Reminist` is now a record from `KEY /template` to the store.
  - Requirement: `node.store` has the type of what `add` received under that key, the union of the stores of the key when the path is only known at run time, and never `never`.
  - Quality: functional correctness, and user error protection. The same template under `GET` and `POST` gave the intersection of both stores, which compiled and then failed at run time.
  - Measured: 9 tests in `test/types/stores.test.ts`. A chain of 200 `add` calls type-checks, with 176,000 type instantiations; `test/types/chain.test.ts` asserts that the cost does not explode.
- **`NullProtoObj` is no longer exported.** It was an internal helper.

### Security

- **`find` no longer keeps every requested path in memory.**
  - Requirement: the memory held by a router depends on its routes and never on the requests it answered.
  - Quality: resource utilization, and security against exhaustion by any client that can send distinct paths.
  - Measured: heap held after 500,000 distinct misses went from 61.0 MB to 0.0 MB. `test/memory.test.ts` asserts the bound for misses, dynamic routes and wildcards.
  - The cost: the removed cache also made repeated lookups of the *same* path cheap. See the table below.
- `find`, `has` and `delete` no longer create a tree for a key they have never seen.

### Fixed

- **Lookups go back when the static choice leads nowhere.**
  - Requirement: if any registered route matches a path, `find` returns one.
  - Quality: functional completeness.
  - Measured: 20,000 lookups on 500 random routers agree with a matcher that uses no tree (`test/matching-oracle.test.ts`). 1.0.8 found nothing for `/users/admin` with `/users/:id` and `/users/admin/:section` registered.
- `[id]` is typed like `:id` in `find`, `ExtractParams`, `RouteToType` and `RouteToAutocomplete`, and every parameter of a route is typed when a catch-all or wildcard follows a dynamic segment.
- `[[id]]` stores its value under `id`. It used `]`.
- One trailing slash is ignored in every template and path: `/about/` finds `/about`, `add('/u/:id/')` replaces `/u/:id`, and `getRoutes` lists one route, which `delete` removes with either spelling.
- **`typescript` is not a peer dependency.**
  - Requirement: the package installs next to any TypeScript version, or none.
  - Quality: installability. With 1.0.8, npm stops with `ERESOLVE` in a project on TypeScript 6.
- TypeScript projects that use CommonJS with `module: node16` can import the package. `require` has its own type declarations; 1.0.8 failed with TS1479.

### Added

- **`reminist/trace`**, with `traceAdd` and `traceFind`, returns the steps of an insertion or a lookup. Experimental.
  - Requirement: a trace reports what `add` and `find` really do, and costs nothing to those who do not import it.
  - Quality: analysability. It runs the matcher and the insertion of the router itself, so the rules exist in one place.
- This changelog and a migration guide. Their examples are type-checked and run by `test/docs.test.ts`.

### Changed

- The publish workflow sends prereleases to their own dist-tag (`beta`, `rc`, otherwise `next`), so `latest` only moves on a release. It also checks types and installs from the frozen lockfile.
- The benchmark has a suite that looks up a different path on every call.

### Lookup time

| Lookup | 1.0.8 | 2.0.0 |
| :--- | ---: | ---: |
| Dynamic route, a new path each time | 1122 ns | 488 ns |
| Wildcard route, a new path each time | 1569 ns | 412 ns |
| Miss, a new path each time | 1226 ns | 346 ns |
| Dynamic route, the same path repeated | 66 ns | 177 ns |
| Miss, the same path repeated | 39 ns | 70 ns |
| Route without parameters | 12 ns | 2 ns |

Creating a router and registering 15 routes went from about 2 µs to about 5 µs, because templates are checked and are no longer remembered from one router to the next.
