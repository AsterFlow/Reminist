import type { AddRoute, DeleteRoute, FindResult, ReministOptions, RouteToAutocomplete, RoutesOf, StoreUnion } from '../types/reminist'
import type { InsertObserver, LookupObserver } from '../types/trace'
import { conflictMessage } from '../utils/conflictMessage'
import { matchNode } from '../utils/matchNode'
import { NullProtoObj } from '../utils/nullPrototype'
import { canonicalPath, isParameterSegment, pathEnd, pathStart, splitPathSegments } from '../utils/path'
import { checkTemplate } from '../utils/checkTemplate'
import { Node } from './Node'

type AnyNode = Node<any, any, any>

/**
 * Reminist - A high-performance, type-safe router based on a segment trie.
 *
 * The trie has one node per path segment (the text between two slashes). It is not a radix
 * tree: a radix tree compresses by character, merging shared prefixes inside a segment into
 * a single edge, while Reminist never splits a segment.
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
  const Context extends Record<string, any> = {},
  const Keys extends readonly string[] = readonly string[]
> {
  private keys: Keys = [] as unknown as Keys
  private rootNodes: Record<string, AnyNode>                 = new NullProtoObj()
  private staticNodeIndex: Record<string, Record<string, AnyNode>> = new NullProtoObj()
  private registeredPaths: Record<string, Record<string, boolean>> = new NullProtoObj()

  /**
   * Initializes a new Reminist router instance.
   * @param options Configuration options including top-level keys.
   */
  constructor(options?: ReministOptions<Keys>) {
    if (options?.keys) this.keys = options.keys

    for (let i = 0, len = this.keys.length; i < len; i++) {
      const method = this.keys[i]!
      this.rootNodes[method]       = new Node({ name: '/', endpoint: false })
      this.staticNodeIndex[method] = new NullProtoObj()
      this.registeredPaths[method] = new NullProtoObj()
    }
  }

  /**
   * Gets or initializes the root node for a specific key.
   * @param key The key (e.g., 'GET') to retrieve the root for.
   * @returns The root Node for the given key.
   */
  getRoot<K extends Keys[number]>(key: K): Node<StoreUnion<RoutesOf<Context, K>>, string, boolean> {
    return this.rootNodes[key] ??= new Node({ name: '/', endpoint: false })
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
      const index = this.staticNodeIndex[key] ??= new NullProtoObj()
      index[template] = new Node<any, string, boolean>({ name: template, endpoint: true, store })
      this.rememberPath(key, template)
      return
    }

    let current: AnyNode = this.getRoot(key)

    for (let i = 0, len = segments.length; i < len; i++) {
      const segment = segments[i]!
      const existing: AnyNode | null | undefined = isParameterSegment(segment)
        ? current.parameterChild
        : current.staticChildren[segment]

      if (existing && existing.name !== segment) {
        observer?.conflict(existing, segment)
        throw new Error(conflictMessage(key, segments, i, existing))
      }

      const child: AnyNode = existing ?? new Node({ name: segment, endpoint: false })
      if (!existing) current.addChild(child)

      observer?.enter(child, !existing)
      current = child
    }

    current.endpoint = true
    current.store    = store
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
   * Fully static routes are answered by the exact-match index. Otherwise the segment trie is
   * walked one segment at a time, preferring the static child and going back to the parameter
   * child when the static one does not lead to a route. Parameters of abandoned branches are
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
    const values: string[]               = []
    const params: Record<string, string> = new NullProtoObj()
    const node                           = this.lookup(key, path as string, values)

    if (node) {
      const names = node.paramNames
      for (let i = 0; i < names.length; i++) params[names[i]!] = values[i]!
    }

    return { node, params } as unknown as FindResult<Context, K, P>
  }

  /**
   * Lookup shared by `find` and the tracing entry point. Writes what each of the
   * `paramNames` of the returned node captured into `values`, at the same index.
   * @internal
   */
  lookup(
    key: Keys[number],
    path: string,
    values: string[],
    observer?: LookupObserver,
  ): AnyNode | null {
    const start       = pathStart(path)
    const end         = pathEnd(path)
    const staticIndex = this.staticNodeIndex[key]
    const staticHit   = staticIndex && (staticIndex[path] ?? (start === 0 || end < path.length ? staticIndex[canonicalPath(path)] : undefined))
    if (staticHit) return staticHit

    const root = this.rootNodes[key]
    if (!root) return null

    return matchNode(root, path, start === end ? end + 1 : start, end, values, 0, observer)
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
    return this.lookup(key, path, []) !== null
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
    const template = canonicalPath(path)
    delete this.registeredPaths[key]?.[template]

    if (this.staticNodeIndex[key]?.[template]) {
      delete this.staticNodeIndex[key]![template]
      return this as any
    }

    const segments = splitPathSegments(path)
    if (segments.length === 0 && path !== '/') return this as any

    let current: AnyNode | undefined = this.rootNodes[key]
    if (!current) return this as any

    const ancestorStack = [current]

    for (let i = 0, len = segments.length; i < len; i++) {
      const segment = segments[i]!
      const child: AnyNode | undefined =
        current.staticChildren[segment] ??
        (current.parameterChild?.name === segment ? current.parameterChild : undefined)

      if (!child) return this as any

      current = child
      ancestorStack.push(current)
    }

    if (!current.endpoint) return this as any

    current.endpoint = false
    current.store    = undefined

    for (let i = ancestorStack.length - 1; i > 0; i--) {
      const node   = ancestorStack[i]!
      const parent = ancestorStack[i - 1]!

      if (!node.endpoint && node.childCount === 0) {
        parent.removeChild(node)
      } else {
        break
      }
    }

    return this as any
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

    const result = new NullProtoObj() as { [K in Keys[number]]: string[] }
    for (let i = 0, len = this.keys.length; i < len; i++) {
      const method = this.keys[i] as Keys[number]
      const paths  = this.registeredPaths[method]
      result[method] = paths ? Object.keys(paths) : []
    }
    return result
  }
}
