# Changelog

Everything that changed in each version, the newest first. Versions follow [Semantic Versioning](https://semver.org/). Times are in nanoseconds (ns) and were measured on one machine, so compare them only with each other.

## 2.1.1

*December 27, 2026.* The README is shorter: one example, the speed table and links to the site. The code is the same as in 2.1.0.

## 2.1.0

*December 27, 2026.* Your code from 2.0.0 keeps working, and every search gives the same result. Searches are faster, and there is one new method.

### Added

- **`match(key, url)`** finds the route without reading its values, and takes a URL with its query, such as `/users/42?tab=posts`. Use it when another library, such as url-ast, reads the values. With two parameters and a query, the whole request goes from 589 to 489 ns in Node and from 436 to 358 in Bun. The search alone takes 98 ns in Node and 89 in Bun, where cutting the query and calling `find` takes 184 and 135.
- **`GUIDE.md`**, inside the package, explains the library on one page, for people and AI agents. The site also has its pages in Markdown, listed in [llms.txt](https://asterflow.github.io/Reminist/llms.txt).

### Changed

- **Searches are faster.** Routes that start with the same letters now share them, so a search stops at the first letter that no route has. With 30 routes and a new path each time, in 2.0.0 and in 2.1.0:

  | Search | Node | Bun |
  |---|---:|---:|
  | Route without parameters | 50 → 45 | 51 → 41 |
  | One parameter | 307 → 113 | 274 → 93 |
  | Several parameters | 434 → 193 | 358 → 149 |
  | Wildcard (`*`) | 266 → 55 | 210 → 47 |
  | No route | 319 → 72 | 305 → 68 |

  With 881 routes, searches that read values take 36 to 80% less time.
- **Two things got slower.** A route without parameters takes longer when there are many routes (54 → 61 ns in Node with 881), or when the very same string is searched again. `add` and `delete` take about 1 to 3 µs for each route.
- The source no longer uses `any` or non-null assertions, and a test keeps it that way.

### Fixed

- A route with thousands of parts made `find` throw `Maximum call stack size exceeded`.
- In TypeScript, `/users/:id` accepted paths such as `/users/1/2/3` and `/users/1//`, although `find` returns no route for them.

## 2.0.0

*December 2, 2026.* This version breaks some code from 1.x. [MIGRATION.md](https://github.com/AsterFlow/Reminist/blob/main/MIGRATION.md) shows what to change, with the code before and after.

### Breaking

- **Only one kind of parameter fits in each place of the path.** `add` now refuses `/files/:name` together with `/files/*`, names both routes and says how to fix it. 1.0.8 accepted the two and then found nothing for `/files/a/b`.
- **`add` refuses routes that could never work**, and the message shows the correction:
  - anything after `*`, `[...path]` or `[[...path]]`;
  - a parameter written wrong, such as `/files/[id`, `/x/:` or `/files/*rest`;
  - the syntax of other routers, such as `:id?`, `:path*` and `:id(\d+)`;
  - the same name twice, such as `/o/:id/i/:id`, which returned only one of the values;
  - an empty part, as in `/a//b`.
- **`[[name]]` takes one part of the path or none.** It took any number, like `[[...name]]`, and it must now come last. With `/u/[[id]]`, the path `/u/a/b` finds no route.
- **A parameter is never empty.** `/users//` no longer finds `/users/:id`. The value of `[...path]` never starts with `/` either: `/docs//etc/passwd` used to give `/etc/passwd`, which `path.resolve` reads as an absolute path.
- **Without a route, `params` is empty.** 1.0.8 returned `{ id: '4' }` even when `node` was `null`. `params` also has no prototype.
- **`ExtractParams` has only the parameters of the route.** Reading a name that the route doesn't have is a type error.
- **The type of the store belongs to each key.** The same route in `GET` and `POST` mixed the types of both, which compiled and then failed when the code ran. If you write the `Context` of `Reminist` by hand, it is now a record from `KEY /route` to the store.
- **`Node` has a single `parameterChild`**, in place of `dynamicChild`, `catchAllChild`, `optionalCatchAllChild`, `wildcardChild` and `dynamicChildCount`. `Node.paramNames` lists the parameters from the root to that node.
- **`NullProtoObj` is no longer exported.** It was an internal helper.

### Security

- **`find` no longer keeps every requested path in memory.** Anyone could fill the memory of a server by requesting paths that don't exist: after 500,000 of them, 1.0.8 held 61 MB. Now it holds nothing. The cost is that searching the same path again is no longer cheaper, as the table below shows.
- `find`, `has` and `delete` no longer create anything for a key they have never seen.

### Fixed

- **The search goes back when the fixed text leads nowhere.** With `/users/:id` and `/users/admin/:section`, 1.0.8 found nothing for `/users/admin`.
- `[id]` has the same types as `:id`, and every parameter of a route is typed, also when the route ends in `*` or `[...path]`.
- `[[id]]` gives its value under `id`. The name came out as `]`.
- One slash at the end is ignored in every route and path. `/about/` finds `/about`, and `add('/u/:id/')` replaces `/u/:id`.
- The package installs next to any version of TypeScript, or without it. With 1.0.8, npm stopped with `ERESOLVE` in a project on TypeScript 6.
- CommonJS projects with `module: node16` can import the package. They failed with TS1479.

### Added

- **`reminist/trace`** has `traceAdd` and `traceFind`, which return each step of an insertion or a search. It is experimental.
- This changelog and the migration guide. The tests run the examples of the guide.

### Changed

- Versions such as `beta` and `rc` go to their own tag on npm, so `latest` only moves on a final release.
- The benchmark also measures searches with a different path on every call.

### Times

| Search | 1.0.8 | 2.0.0 |
| :--- | ---: | ---: |
| One parameter, a new path each time | 1122 ns | 488 ns |
| Wildcard (`*`), a new path each time | 1569 ns | 412 ns |
| No route, a new path each time | 1226 ns | 346 ns |
| One parameter, the same path again | 66 ns | 177 ns |
| No route, the same path again | 39 ns | 70 ns |
| Route without parameters | 12 ns | 2 ns |

Creating a router and adding 15 routes went from about 2 to 5 µs, because each route is now checked.

## 1.0.8

*March 19, 2026.* The code is the same as in 1.0.7. The package no longer carries the benchmark and the GitHub settings.

## 1.0.7

*March 19, 2026.*

- **`add` returns the router**, so the calls can be chained, and TypeScript learns the store and the parameters of each route from them.
- **`Reminist.create().withData()` is gone.** Create the router with `new Reminist({ keys })`.
- **`getRoutes`** lists the routes, of one key or of all.
- **`delete` returns the router**, no longer `true` or `false`, and now also removes routes with parameters. Before, they stayed.
- A router created without `keys` lost the routes with parameters.
- The properties of `Node` got new names: `static`, `dynamic`, `catchAll`, `optionalCatchAll` and `wildcard` became `staticChildren`, `dynamicChild`, `catchAllChild`, `optionalCatchAllChild` and `wildcardChild`.
- The first published benchmark, a new README, and documentation of each method in the editor.

## 1.0.6

*October 31, 2025.*

- **`/users/:id` and `/users/:id/posts` work together.** The second one erased the first.
- `add` throws an error when two routes use different names in the same place, such as `/users/:id` and `/users/:name/posts`.
- The repository moved to the AsterFlow organization.

## 1.0.5

*June 12, 2025.* `node.store` has the type of the route you searched. In 1.0.4, it had the types of all of them.

## 1.0.4

*June 12, 2025.* `withData` takes the list of routes and the type of the store of each one, so the editor suggests the paths.

## 1.0.3

*May 27, 2025.*

- TypeScript finds the types of the package. The path to them pointed to a file that wasn't there.
- The children of a `Node` became public: `static`, `dynamic`, `catchAll`, `optionalCatchAll` and `wildcard`.
- Faster searches, and `rou3` joined the benchmark.

## 1.0.2

*May 27, 2025.* `keys` became optional, and a search stops earlier when no parameter could match.

## 1.0.1

*May 26, 2025.* Links of the README and information of the package on npm.

## 1.0.0

*May 26, 2025.* The first version. The router came out of AsterFlow into its own package, with fixed text, `:id`, `[id]`, `[...path]`, `[[...path]]` and `*`.
