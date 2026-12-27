import type { AnyNode } from '../controllers/Node'
import { NodeType } from '../types/node'
import type { LookupObserver } from '../types/trace'

/** The end of the segment that starts at `start`. */
function segmentEndOf(path: string, start: number, end: number): number {
  const slash = path.indexOf('/', start)
  return slash === -1 || slash > end ? end : slash
}

/**
 * Walks the trie segment by segment, as `search` does letter by letter, and tells the observer each
 * step. Only the trace uses it. Text wins over a parameter in the same place.
 */
export function matchNode(
  node: AnyNode,
  path: string,
  start: number,
  end: number,
  observer: LookupObserver,
): AnyNode | null {
  let entered = 0

  for (;;) {
    const parameter = node.parameterChild

    if (start > end) {
      if (node.endpoint) return node

      if (parameter?.endpoint && (parameter.type === NodeType.OptionalCatchAll || parameter.type === NodeType.OptionalDynamic)) {
        observer.enter(parameter, '')
        return parameter
      }

      observer.miss(node)
      break
    }

    const segmentEnd  = segmentEndOf(path, start, end)
    const staticChild = node.staticChildren[path.substring(start, segmentEnd)]

    if (staticChild) {
      observer.enter(staticChild, staticChild.name)

      if (!parameter) {
        entered++
        node  = staticChild
        start += staticChild.name.length + 1
        continue
      }

      const found = matchNode(staticChild, path, start + staticChild.name.length + 1, end, observer)
      if (found) return found
      observer.leave()
    }


    // A parameter never takes an empty segment (`//`): its value is always text, and the value of a
    // rest parameter never starts with a slash.
    if (!parameter || segmentEnd === start) {
      if (!staticChild) observer.miss(node, path.substring(start, segmentEnd))
      break
    }


    if (parameter.type === NodeType.Dynamic || parameter.type === NodeType.OptionalDynamic) {
      observer.enter(parameter, path.substring(start, segmentEnd))
      entered++
      node  = parameter
      start = segmentEnd + 1
      continue
    }

    // A rest parameter is always the last segment of its route, so it is an endpoint.
    observer.enter(parameter, path.substring(start, end))
    return parameter
  }

  for (; entered > 0; entered--) observer.leave()
  return null
}
