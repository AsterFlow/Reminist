import { Node, type AnyNode } from '../controllers/Node'
import { NodeType } from '../types/node'

const KIND_LABELS: Record<NodeType, string> = {
  [NodeType.Static]:           'static segment',
  [NodeType.Dynamic]:          'dynamic',
  [NodeType.CatchAll]:         'catch-all',
  [NodeType.OptionalCatchAll]: 'optional catch-all',
  [NodeType.Wildcard]:         'wildcard',
  [NodeType.OptionalDynamic]:  'optional',
}

/** Rebuilds the template of the first route registered at or below `node`. */
function firstRouteBelow(node: AnyNode, prefix: string): string {
  let current = node
  let route   = `${prefix}/${node.name}`

  while (!current.endpoint) {
    const next = Object.values(current.staticChildren)[0] ?? current.parameterChild
    if (!next) break

    current = next
    route  += `/${current.name}`
  }

  return route
}

/**
 * Explains why a route was refused: both routes, the two segments that compete, and the fix.
 *
 * @param key The key group the route was being added to.
 * @param segments Segments of the refused route.
 * @param index Index of the refused segment.
 * @param segment The refused segment.
 * @param existing The parameter node that already sits at that position.
 */
export function conflictMessage(
  key: string,
  segments: string[],
  index: number,
  segment: string,
  existing: AnyNode,
): string {
  const prefix  = segments.slice(0, index).map(name => `/${name}`).join('')
  const refused = `/${segments.join('/')}`
  const type    = Node.resolveSegmentType(segment).type

  const fix = type === existing.type
    ? `Use the same segment in both routes ("${existing.name}" or "${segment}").`
    : `Keep only one of them, or move one under its own static segment, such as "${prefix}/all/${segments.slice(index).join('/')}".`

  return `[Reminist] Cannot add ${key} "${refused}": it conflicts with "${firstRouteBelow(existing, prefix)}". ` +
    `Under "${prefix || '/'}", "${segment}" (${KIND_LABELS[type]}) and "${existing.name}" (${KIND_LABELS[existing.type]}) ` +
    `match the same requests, and a parent accepts only one parameter segment. ${fix}`
}
