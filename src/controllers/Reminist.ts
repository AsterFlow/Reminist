import type { AddRoute, DeleteRoute, FindResult, PathOf, ReministOptions, RouteToAutocomplete, RoutesOf, StoreUnion } from '../types/reminist'
import type { InsertObserver } from '../types/trace'
import { conflictMessage } from '../utils/conflictMessage'
import { Edge, ends, plant, search, starts, uproot } from '../utils/letterTree'
import { NullProtoObj, WildcardParams } from '../utils/nullPrototype'
import { canonicalPath, isParameterSegment, pathEnd, pathStart, splitPathSegments } from '../utils/path'
import { CHAR_SLASH } from '../utils/charCodes'
import { checkTemplate } from '../utils/checkTemplate'
import { Node, type AnyNode } from './Node'
import { NodeType } from '../types/node'

/**
 * Reminist - A high-performance, type-safe router based on a radix tree.
 *
 * Two trees hold the routes. The radix tree joins the letters that routes have in common, and
 * answers every search. The segment trie has one node per path segment (the text between two
 * slashes): it finds conflicts, holds the data and explains a search in a trace.
 *
 * Supports static routes, dynamic parameters, catch-all, and wildcards with
 * full TypeScript inference for parameters and stored data.
 *
 * A parent holds any number of static children and at most one parameter child, so a request
 * never has two parameter routes to choose from. Lookups try the static child first and go back
 * to the parameter child when the static one does not lead to a route.
 *
 * @template Context The registered routes: a record from `KEY /template` to the type of the data.
 * @template Keys A readonly array of keys (e.g., HTTP methods) used to group routes.
 */
export class Reminist<
  const Context extends Record<string, unknown> = {},
  const Keys extends readonly string[] = readonly string[]
> {
  private readonly keys: readonly Keys[number][]
  private rootNodes: Record<string, AnyNode>                 = new NullProtoObj()
  private searchTrees: Record<string, Edge>                      = new NullProtoObj()
  private staticNodes: Record<string, Record<string, AnyNode>>     = new NullProtoObj()
  private registeredPaths: Record<string, Record<string, boolean>> = new NullProtoObj()

  /**
   * Initializes a new Reminist router instance.
   * @param options Configuration options including top-level keys.
   */
  constructor(options?: ReministOptions<Keys>) {
    this.keys = options?.keys ?? []

    for (const method of this.keys) {
      this.rootNodes[method]       = new Node({ name: '/', endpoint: false })
      this.registeredPaths[method] = new NullProtoObj()
    }
  }

  /**
   * Gets or initializes the root node for a specific key.
   * @param key The key (e.g., 'GET') to retrieve the root for.
   * @returns The root Node for the given key.
   */
  getRoot<K extends Keys[number]>(key: K): Node<StoreUnion<RoutesOf<Context, K>>, string, boolean> {
    const root = this.rootNodes[key] ??= new Node({ name: '/', endpoint: false })
    return root as Node<StoreUnion<RoutesOf<Context, K>>, string, boolean>
  }

  /**
   * Registers a new route in the router.
   *
   * @template P The path template string.
   * @template S The type of data to store with this route.
   * @param key The key group for this route (e.g., 'GET').
   * @param path The route path template (e.g., '/users/:id').
   * @param store The data/handler to associate with this route.
   * @returns The same router, with the route added to its context types.
   * @throws {Error} When the template is malformed (see the message for the correction), or when the parent segment already has a different parameter child, such as
   * `/files/*` after `/files/:name`. The router is left unchanged.
   */
  add<P extends string, S, K extends Keys[number]>(
    key: K,
    path: P,
    store: S,
  ): AddRoute<Context, Keys, K, P, S> {
    this.insert(key, path, store)
    return this as unknown as AddRoute<Context, Keys, K, P, S>
  }

  /**
   * Insertion shared by `add` and the tracing entry point.
   * @internal
   */
  insert(key: Keys[number], path: string, store: unknown, observer?: InsertObserver): void {
    const segments = splitPathSegments(path)
    const template = canonicalPath(path)
    checkTemplate(key, path, segments)

    if (!segments.some(isParameterSegment)) {
      const nodes = this.staticNodes[key] ??= new NullProtoObj<AnyNode>()
      const node  = nodes[template] = new Node<unknown, string, true>({ name: template, endpoint: true, store })
      plant(this.searchTrees[key] ??= new Edge(''), segments, node)
      this.rememberPath(key, template)
      return
    }

    let current: AnyNode = this.getRoot(key)

    for (const [i, segment] of segments.entries()) {
      const existing: AnyNode | null | undefined = isParameterSegment(segment)
        ? current.parameterChild
        : current.staticChildren[segment]

      if (existing && existing.name !== segment) {
        observer?.conflict(existing, segment)
        throw new Error(conflictMessage(key, segments, i, segment, existing))
      }

      const child: AnyNode = existing ?? new Node({ name: segment, endpoint: false })
      if (!existing) current.addChild(child)

      observer?.enter(child, !existing)
      current = child
    }

    current.endpoint = true
    current.store    = store
    plant(this.searchTrees[key] ??= new Edge(''), segments, current)
    this.rememberPath(key, template)
  }

  /** Records the template for `getRoutes`. */
  private rememberPath(key: Keys[number], path: string): void {
    const paths = this.registeredPaths[key]
    if (paths) paths[path] = true
  }

  /**
   * Finds a registered route matching the given path.
   *
   * The radix tree is walked by comparing letters in place, preferring text and going back to a
   * parameter when the text does not lead to a route. Parameters of abandoned branches are
   * discarded, and a miss has no parameters. Nothing about the requested path is kept.
   *
   * @template P The literal path string to search for.
   * @param key The key group to search within (e.g., 'GET').
   * @param path The actual path to match.
   * @returns An object containing the matched node (if any) and extracted parameters.
   */
  find<K extends Keys[number], const P extends RouteToAutocomplete<Extract<keyof RoutesOf<Context, K>, string>> | (string & {})>(
    key: K,
    path: P,
  ): FindResult<Context, K, P> {
    const tree = this.searchTrees[key]
    const size = path.length
    // The same as `lookup`, written here because a search is short enough for the extra calls to show.
    const node = tree === undefined ? null : search(
      tree,
      path,
      path.charCodeAt(0) === CHAR_SLASH ? 1 : 0,
      size > 1 && path.charCodeAt(size - 1) === CHAR_SLASH ? size - 1 : size,
    )
    if (node === null) return { node, params: new NullProtoObj() } as unknown as FindResult<Context, K, P>

    const names = node.paramNames
    if (names.length === 0) return { node, params: new NullProtoObj() } as unknown as FindResult<Context, K, P>

    // The name `*` is known in advance, which makes this object cheaper than one with any name.
    if (node.type === NodeType.Wildcard && names.length === 1) {
      return { node, params: new WildcardParams(path.substring(starts[0] ?? 0, ends[0])) } as unknown as FindResult<Context, K, P>
    }

    const params: Record<string, string> = new NullProtoObj()
    for (let i = 0; i < names.length; i++) {
      const name = names[i]
      if (name !== undefined) params[name] = path.substring(starts[i] ?? 0, ends[i])
    }

    return { node, params } as unknown as FindResult<Context, K, P>
  }

  /**
   * Finds the route of a URL without reading its values, for when another library reads them.
   * It takes the URL as a server receives it: the query does not count. A `#` is not looked for,
   * because browsers never send it.
   *
   * @param key The key of the route, such as `GET`.
   * @param url The path, with or without a query, such as `/users/42?tab=posts`.
   * @returns The node of the route, or `null`. What you gave to `add` is in `node.store`.
   */
  match<K extends Keys[number], const Url extends RouteToAutocomplete<Extract<keyof RoutesOf<Context, K>, string>> | (string & {})>(
    key: K,
    url: Url,
  ): FindResult<Context, K, PathOf<Url>>['node'] {
    const tree = this.searchTrees[key]
    if (tree === undefined) return null

    let end = url.indexOf('?')
    if (end === -1) end = url.length
    if (end > 1 && url.charCodeAt(end - 1) === CHAR_SLASH) end--

    return search(tree, url, url.charCodeAt(0) === CHAR_SLASH ? 1 : 0, end) as FindResult<Context, K, PathOf<Url>>['node']
  }

  /**
   * Lookup shared by `find`, `has` and the tracing entry point. Writes the place of the value of
   * each of the `paramNames` of the returned node to `starts` and `ends`.
   * @internal
   */
  lookup(key: Keys[number], path: string): AnyNode | null {
    const tree = this.searchTrees[key]
    return tree === undefined ? null : search(tree, path, pathStart(path), pathEnd(path))
  }

  /**
   * The trie of a key, if it has one. For the tracing entry point.
   * @internal
   */
  trieOf(key: Keys[number]): AnyNode | undefined {
    return this.rootNodes[key]
  }

  /**
   * Checks if a route exists for the given path.
   * 
   * @param key The key group to check.
   * @param path The path to check for.
   * @returns True if the path is registered.
   */
  has<K extends Keys[number], const P extends RouteToAutocomplete<Extract<keyof RoutesOf<Context, K>, string>> | (string & {})>(
    key: K,
    path: P,
  ): boolean {
    return this.lookup(key, path) !== null
  }

  /**
   * Deletes a registered route.
   * 
   * @template P The route path to delete.
   * @param key The key group containing the route.
   * @param path The path template to remove.
   * @returns The Reminist instance with updated context types.
   */
  delete<K extends Keys[number], P extends Extract<keyof RoutesOf<Context, K>, string> | (string & {})>(
    key: K,
    path: P,
  ): DeleteRoute<Context, Keys, K, P> {
    this.remove(key, path)
    return this as unknown as DeleteRoute<Context, Keys, K, P>
  }

  private remove(key: Keys[number], path: string): void {
    const template = canonicalPath(path)
    delete this.registeredPaths[key]?.[template]

    const segments   = splitPathSegments(path)
    const tree       = this.searchTrees[key]
    const staticNode = this.staticNodes[key]?.[template]
    if (staticNode) {
      delete this.staticNodes[key]?.[template]
      if (tree) uproot(tree, segments, staticNode)
      return
    }

    if (segments.length === 0 && path !== '/') return

    let current: AnyNode | undefined = this.rootNodes[key]
    if (!current) return

    const parents: AnyNode[] = []

    for (const segment of segments) {
      const child: AnyNode | undefined =
        current.staticChildren[segment] ??
        (current.parameterChild?.name === segment ? current.parameterChild : undefined)

      if (!child) return

      parents.push(current)
      current = child
    }

    if (!current.endpoint) return

    current.endpoint = false
    current.store    = undefined
    if (tree) uproot(tree, segments, current)

    for (let parent = parents.pop(); parent && !current.endpoint && current.childCount === 0; parent = parents.pop()) {
      parent.removeChild(current)
      current = parent
    }
  }

  /**
   * Retrieves all registered routes for a specific key or all keys.
   * 
   * @param key Optional key to filter routes.
   * @returns If key is provided, an array of routes. Otherwise, a record of all keys and their routes.
   */
  getRoutes<K extends Keys[number]>(key: K): string[]
  getRoutes(): { [K in Keys[number]]: string[] }
  getRoutes<K extends Keys[number]>(
    key?: K,
  ): { [K in Keys[number]]: string[] } | string[] {
    if (key) {
      const paths = this.registeredPaths[key]
      return paths ? Object.keys(paths) : []
    }

    const result: Record<string, string[]> = new NullProtoObj<string[]>()
    for (const method of this.keys) {
      const paths  = this.registeredPaths[method]
      result[method] = paths ? Object.keys(paths) : []
    }
    return result as { [K in Keys[number]]: string[] }
  }
}
