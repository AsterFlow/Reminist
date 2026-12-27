import type { Reminist } from './controllers/Reminist'
import { NodeType } from './types/node'
import type { ReministStep } from './types/trace'
import { Node, type AnyNode } from './controllers/Node'
import { matchNode } from './utils/matchNode'
import { pathEnd, pathStart, splitPathSegments } from './utils/path'

export type { ReministStep, ReministStepKind } from './types/trace'

/** The part of a step that identifies a node. */
function describe(node: AnyNode): Pick<ReministStep, 'nodeName' | 'nodeType'> {
  return { nodeName: node.name, nodeType: node.type }
}

/**
 * Inserts a route like `router.add`, returning the ordered steps taken.
 * A conflict is reported as a final `conflict` step instead of throwing.
 *
 * @experimental The shape of the steps may change in a minor release.
 * @param router The router that receives the route.
 * @param key The key group for the route.
 * @param path The route path template.
 * @param store The data to associate with the route. Defaults to the path itself.
 * @example
 * ```ts
 * import { Reminist } from 'reminist'
 * import { traceAdd } from 'reminist/trace'
 *
 * const router = new Reminist({ keys: ['GET'] })
 * const steps  = traceAdd(router, 'GET', '/users/:id')
 * console.log(steps.map(step => step.kind)) // [ 'split', 'create', 'create', 'endpoint' ]
 * ```
 */
export function traceAdd<Keys extends readonly string[], Context extends Record<string, unknown> = Record<string, unknown>>(
  router: Reminist<Context, Keys>,
  key: Keys[number],
  path: string,
  store: unknown = path,
): ReministStep[] {
  const steps: ReministStep[] = [{ kind: 'split', depth: 0, segments: splitPathSegments(path) }]
  let last: AnyNode | undefined
  let depth   = 0
  let refused = false

  try {
    router.insert(key, path, store, {
      enter(node, created) {
        last = node
        steps.push({ kind: created ? 'create' : 'reuse', depth: ++depth, segment: node.name, ...describe(node) })
      },
      conflict(existing, segment) {
        refused = true
        steps.push({
          kind: 'conflict',
          depth: depth + 1,
          segment,
          ...describe(existing),
          message: `${segment} conflicts with ${existing.name}`,
        })
      },
    })
  } catch (error) {
    if (!refused) throw error
    return steps
  }

  steps.push(last
    ? { kind: 'endpoint', depth, ...describe(last) }
    : { kind: 'static-index-store', depth: 0, nodeName: path, nodeType: NodeType.Static })
  return steps
}

/**
 * Looks up a path with the same matcher as `router.find`, returning the ordered steps taken.
 * The router is not changed. The final step is either `endpoint` (with params) or `fail`.
 *
 * When an attempt is abandoned the trace records a `dead-end` step, then a `backtrack` step (the
 * return to the node that still has an alternative), and carries on with that alternative.
 *
 * @experimental The shape of the steps may change in a minor release.
 * @param router The router to search.
 * @param key The key group to search within.
 * @param path The path to match.
 * @example
 * ```ts
 * import { Reminist } from 'reminist'
 * import { traceFind } from 'reminist/trace'
 *
 * const router = new Reminist({ keys: ['GET'] }).add('GET', '/users/:id', 'user')
 * const steps  = traceFind(router, 'GET', '/users/42')
 * console.log(steps.at(-1)?.params) // { id: '42' }
 * ```
 */
export function traceFind<Keys extends readonly string[], Context extends Record<string, unknown> = Record<string, unknown>>(
  router: Reminist<Context, Keys>,
  key: Keys[number],
  path: string,
): ReministStep[] {
  const steps: ReministStep[] = [{ kind: 'split', depth: 0, segments: splitPathSegments(path) }]
  const root: AnyNode = new Node({ name: '/', endpoint: false })
  const visited: Array<{ node: AnyNode, value: string }> = [{ node: root, value: '' }]

  const currentParams = (): Record<string, string> => Object.fromEntries(
    visited.filter(({ node }) => node.type !== NodeType.Static).map(({ node, value }) => [node.paramName, value])
  )

  const hit   = router.lookup(key, path)
  const trie  = router.trieOf(key)
  const start = pathStart(path)
  const end   = pathEnd(path)

  // Only the node of a route without parameters is named by its whole path. It is not in the trie.
  const found = hit?.name.startsWith('/') || !trie ? hit : matchNode(trie, path, start === end ? end + 1 : start, end, {
    enter(child, value) {
      const parent = visited.at(-1)?.node ?? root
      const depth  = visited.length
      const last   = steps.at(-1)

      if (last?.kind === 'fail') {
        last.kind = 'dead-end'
        steps.push({ kind: 'backtrack', depth: depth - 1, segment: value.split('/')[0], ...describe(parent), params: currentParams() })
      }

      visited.push({ node: child, value })

      if (child.type === NodeType.Static) {
        steps.push({ kind: 'match-static', depth, segment: value, ...describe(child) })
        return
      }

      steps.push({
        kind: child.type === NodeType.Dynamic || child.type === NodeType.OptionalDynamic ? 'match-dynamic' : 'capture-rest',
        depth,
        segment: value,
        ...describe(child),
        params: currentParams(),
      })
    },
    leave() {
      visited.pop()
    },
    miss(node, segment) {
      const atEnd = segment === undefined

      steps.push({
        kind: 'fail',
        depth: atEnd ? visited.length - 1 : visited.length,
        ...(atEnd ? describe(node) : { segment }),
        params: currentParams(),
        message: atEnd ? `${node.name} is not an endpoint` : `no child of ${node.name} matches ${segment}`,
      })
    },
  })

  if (!found) {
    if (steps.length === 1) steps.push({ kind: 'fail', depth: 0, params: {}, message: `no route is registered for ${key}` })
    return steps
  }

  const endpoint: ReministStep = { kind: 'endpoint', depth: visited.length - 1, ...describe(found), params: currentParams() }

  return visited.length === 1
    ? [{ kind: 'static-index-hit', depth: 0, ...describe(found) }, endpoint]
    : [...steps, endpoint]
}
