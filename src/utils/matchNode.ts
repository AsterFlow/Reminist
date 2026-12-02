import type { Node } from '../controllers/Node'
import { NodeType } from '../types/node'
import type { LookupObserver } from '../types/trace'

/**
 * Matches what is left of a path against the trie below `node`. This is the only place that
 * knows the matching rules: the static child first, then the parameter child, and back to the
 * parent when a choice does not reach an endpoint.
 *
 * Each trie node is visited at most once, so the cost is bounded by the registered routes and
 * never by the length of the path.
 *
 * @param node The node the search stands on.
 * @param path The whole path being looked up.
 * @param start Index of the next segment; greater than `end` when every segment was consumed.
 * @param end Index just past the last segment.
 * @param values Receives what each parameter on the way captured, in the order of
 * `Node.paramNames`. Entries past the parameters of the returned node are leftovers of abandoned
 * branches and must be ignored.
 * @param count How many parameters were captured above `node`.
 * @param observer Told about every choice, to build a trace.
 * @returns The endpoint reached, or null.
 */
export function matchNode<Data>(
  node: Node<Data, any, any>,
  path: string,
  start: number,
  end: number,
  values: string[],
  count: number,
  observer?: LookupObserver,
): Node<Data, any, any> | null {
  const parameter = node.parameterChild

  if (start > end) {
    if (node.endpoint) return node

    if (parameter?.endpoint && (parameter.type === NodeType.OptionalCatchAll || parameter.type === NodeType.OptionalDynamic)) {
      observer?.enter(parameter, '')
      values[count] = ''
      return parameter
    }

    observer?.miss(node)
    return null
  }

  const slash       = path.indexOf('/', start)
  const segmentEnd  = slash === -1 || slash > end ? end : slash
  const segment     = path.substring(start, segmentEnd)
  // Hashing a fresh string is the expensive part of the lookup, so nodes without static children skip it.
  const staticChild = node.childCount > (parameter ? 1 : 0) ? node.staticChildren[segment] : undefined

  if (staticChild) {
    observer?.enter(staticChild, segment)
    const found = matchNode(staticChild, path, segmentEnd + 1, end, values, count, observer)
    if (found) return found
    observer?.leave()
  }

  // A parameter never takes an empty segment (`//`): its value is always text, and the value of a
  // rest parameter never starts with a slash.
  if (parameter && segmentEnd === start) {
    if (!staticChild) observer?.miss(node, segment)
    return null
  }

  if (parameter?.type === NodeType.Dynamic || parameter?.type === NodeType.OptionalDynamic) {
    observer?.enter(parameter, segment)
    values[count] = segment
    const found = matchNode(parameter, path, segmentEnd + 1, end, values, count + 1, observer)
    if (found) return found
    observer?.leave()
    return null
  }

  if (parameter?.endpoint) {
    const rest = path.substring(start, end)
    observer?.enter(parameter, rest)
    values[count] = rest
    return parameter
  }

  if (!staticChild) observer?.miss(node, segment)
  return null
}
