import type { Node } from '../controllers/Node'
import type { Reminist } from '../controllers/Reminist'

/**
 * Options for configuring the Reminist router instance.
 * @template Keys A readonly array of string keys (e.g., HTTP methods).
 */
export type ReministOptions<Keys extends readonly string[]> = {
  keys: Keys
}

/** Name of the parameter taken by one route segment, or never when it is static. */
type SegmentParam<Segment extends string> =
  Segment extends `:${infer Param}` ? Param
  : Segment extends `[[...${infer Param}]]` ? Param
  : Segment extends `[[${infer Param}]]` ? Param
  : Segment extends `[...${infer Param}]` ? Param
  : Segment extends `[${infer Param}]` ? Param
  : Segment extends `*${string}` ? '*'
  : never

/** Names of every parameter of a route template. */
type RouteParams<T extends string> = T extends `${infer Segment}/${infer Rest}`
  ? SegmentParam<Segment> | RouteParams<Rest>
  : SegmentParam<T>

/** Text accepted by one route segment. */
type SegmentToType<Segment extends string> = [SegmentParam<Segment>] extends [never] ? Segment : string

/** Placeholder shown for one route segment. */
type SegmentToAutocomplete<Segment extends string> =
  Segment extends `:${infer Param}` ? `<${Param}>`
  : Segment extends `[[${string}]]` ? `<${Segment}>`
  : Segment extends `[${infer Param}]` ? `<${Param}>`
  : Segment extends `*${string}` ? '<*>'
  : Segment

/**
 * Transforms a route template into the type of the paths it matches.
 * @template T The route template string.
 */
export type RouteToType<T extends string> = T extends `${infer Parent}/[[${string}]]`
  ? RouteToType<Parent> | `${RouteToType<Parent>}/${string}`
  : T extends `${infer Segment}/${infer Rest}`
  ? `${SegmentToType<Segment>}/${RouteToType<Rest>}`
  : SegmentToType<T>

/**
 * Transforms a route template into an autocomplete-friendly string.
 * @template T The route template string.
 */
export type RouteToAutocomplete<T extends string> = T extends `${infer Segment}/${infer Rest}`
  ? `${SegmentToAutocomplete<Segment>}/${RouteToAutocomplete<Rest>}`
  : SegmentToAutocomplete<T>

/** Whether a segment of a template takes `Text`, which has no slash. A parameter never takes an empty text. */
type SegmentAccepts<Segment extends string, Text extends string> =
  [SegmentParam<Segment>] extends [never] ? Text extends Segment ? true : false
  : Text extends '' ? false : true

/** Compares one segment at a time, as the router does, both without the first slash. */
type PathAccepts<T extends string, P extends string> =
  T extends `[...${string}]` | `[[...${string}]]` | `*${string}` ? P extends '' | `/${string}` ? false : true
  : T extends `${infer Segment}/${infer Rest}`
    ? P extends `${infer Text}/${infer End}`
      ? SegmentAccepts<Segment, Text> extends true ? PathAccepts<Rest, End> : false
      : Rest extends `[[${string}]]` ? SegmentAccepts<Segment, P> : false
    : P extends `${string}/${string}` ? false : SegmentAccepts<T, P>

/** The root path has no segments, so only the root itself or an optional segment takes it. */
type PathMatches<T extends string, P extends string> =
  P extends '' ? T extends '' | `[[${string}]]` ? true : false : PathAccepts<T, P>

/**
 * Registered templates matched by a path.
 * @template P The path to match.
 * @template R The registered route templates.
 */
export type MatchRoute<P extends string, R extends string> =
  R extends unknown
    ? PathMatches<R extends `/${infer T}` ? T : R, P extends `/${infer Rest}` ? Rest : P> extends true ? R : never
    : never

/**
 * Extracts the parameters of a route template. Templates without parameters, and paths that match
 * no known route, give `Record<string, string>`.
 * @template T The route template string.
 */
export type ExtractParams<T extends string> = [T] extends [never]
  ? Record<string, string>
  : T extends unknown
    ? [RouteParams<T>] extends [never]
      ? Record<string, string>
      : { [Param in RouteParams<T>]: string }
    : never

/** A path as the router stores it: a leading slash and no trailing slash. */
export type CanonicalPath<P extends string> =
  string extends P ? P
  : P extends '' | '/' ? '/'
  : P extends `/${string}` ? (P extends `${infer Rest}/` ? Rest : P)
  : CanonicalPath<`/${P}`>

/** The path of a URL that starts at its path: what comes before the first `?`. */
export type PathOf<Url extends string> =
  Url extends `${infer Before}?${string}` ? Before : Url

/** `true` for `string` and for patterns such as `` `/users/${string}` ``. */
type IsRuntimePath<P extends string> = {} extends Record<P, 1> ? true : false

/** Whether a route cannot be named because its key or its template is known only at run time. */
type IsRuntimeRoute<Key extends string, P extends string> = string extends Key ? true : IsRuntimePath<P>

/**
 * Name of a route in the context of a router: the key, a space and the template, such as `GET /users/:id`.
 * The templates of a key known only at run time share the name `GET `, and the routes whose key is
 * known only at run time share the name ` `.
 */
type RouteName<Key extends string, P extends string> =
  string extends Key ? ' ' : `${Key} ${IsRuntimePath<P> extends true ? '' : CanonicalPath<P>}`

/**
 * Routes that `Key` may have, as a record from template to store. The routes known only at run time are
 * together under the empty template.
 */
export type RoutesOf<Context, Key extends string> =
  [keyof Context] extends [never] ? {}
  : string extends Key | keyof Context
    ? Record<string, Context[keyof Context]>
    : { [Route in keyof Context as Route extends ' ' ? '' : Route extends `${Key} ${infer P}` ? P : never]: Context[Route] }

/** Any store of a record of routes, or `unknown` when the type knows no route. */
export type StoreUnion<Routes> = [keyof Routes] extends [never] ? unknown : Routes[keyof Routes]

/** Store of the templates known only at run time, which may match any path. */
type RuntimeStore<Routes> = Routes extends { '': infer S } ? S : never

/**
 * Router after `add(key, path, store)`. A template registered again takes the new store. A template or a
 * key known only at run time makes its store possible for every path it may match.
 *
 * Keep the cost of a long chain of `add` in mind when changing this: the condition around the router must
 * not mention `Context`, and neither must the type of the added route, or the cost doubles with each call.
 * @template Context The context before the call.
 */
export type AddRoute<Context extends Record<string, unknown>, Keys extends readonly string[], Key extends string, P extends string, S> =
  IsRuntimeRoute<Key, P> extends true
    ? Reminist<Omit<Context, RouteName<Key, P>> & { [Route in RouteName<Key, P>]: S | Context[Route & keyof Context] }, Keys>
    : Reminist<
      ([RouteName<Key, P> & keyof Context] extends [never] ? Context : Omit<Context, RouteName<Key, P>>)
      & { [Route in RouteName<Key, P>]: S },
      Keys
    >

/** Router after `delete(key, path)`. A path known only at run time may be any route, so every type is kept. */
export type DeleteRoute<Context extends Record<string, unknown>, Keys extends readonly string[], Key extends string, P extends string> =
  Reminist<IsRuntimeRoute<Key, P> extends true ? Context : Omit<Context, RouteName<Key, P>>, Keys>

/** Result of a lookup among `Routes`, when `Matched` are the templates that accept the path. */
type Found<Routes, P extends string, Matched extends string> = {
  node: Node<[Matched] extends [never] ? StoreUnion<Routes> : Routes[Matched & keyof Routes] | RuntimeStore<Routes>, string, true> | null
  params: [Matched] extends [never]
    ? Record<string, IsRuntimePath<P> extends true ? string : string | undefined>
    : ExtractParams<Matched>
}

/**
 * Result of `find(key, path)`. A literal path selects the store and the parameters of its route.
 * A path known only at run time may be any route of the key, so `store` is the union of their stores.
 */
export type FindResult<Context, Key extends string, P extends string> =
  Key extends unknown
    ? Found<
      RoutesOf<Context, Key>,
      P,
      IsRuntimePath<P> extends true ? never : MatchRoute<CanonicalPath<P>, Extract<keyof RoutesOf<Context, Key>, string>>
    >
    : never
