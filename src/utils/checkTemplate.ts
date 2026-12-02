import { Node } from '../controllers/Node'
import { NodeType } from '../types/node'

/** A whole parameter segment: `:name`, `[name]`, `[...name]`, `[[...name]]`, `[[name]]` or `*`. */
const PARAMETER_SEGMENT = /^(?:\*|:[^[\]]+|\[(?:\.{3})?[^[\].][^[\]]*\]|\[\[(?:\.{3})?[^[\].][^[\]]*\]\])$/

/** What other routers write after a name: `:id?`, `:path*` and `:id(\d+)`. */
const UNSUPPORTED_MARKER = /[?()]|[^*]\*/

/** Segments that take the rest of the path. */
const REST_TYPES: readonly NodeType[] = [NodeType.CatchAll, NodeType.OptionalCatchAll, NodeType.Wildcard]

/** What is wrong with the segment at `index`, with the correction, or undefined. */
function findMistake(segments: string[], index: number, names: Set<string>): string | undefined {
  const segment             = segments[index]!
  const { type, paramName } = Node.resolveSegmentType(segment)

  if (segment === '') return 'it has an empty segment. Remove the repeated "/".'
  if (type === NodeType.Static) return undefined

  if (UNSUPPORTED_MARKER.test(segment)) {
    return `"${segment}" has an optional marker or a pattern, which are not supported. ` +
      'Write "[[name]]" for an optional segment, "[...name]" for several, and check the value after the lookup.'
  }

  if (!PARAMETER_SEGMENT.test(segment)) {
    return `"${segment}" is not a valid parameter. Write ":name", "[name]", "[[name]]", "[...name]", "[[...name]]" or "*".`
  }

  if (names.has(paramName)) return `the parameter "${paramName}" appears twice, and one value would replace the other. Rename one of them.`
  names.add(paramName)

  if (type === NodeType.OptionalDynamic && index < segments.length - 1) {
    return `"${segment}" may be absent, so it must be the last segment. Register one route with ":${paramName}" and one without it.`
  }

  if (REST_TYPES.includes(type) && index < segments.length - 1) {
    return `"${segment}" takes the rest of the path, so "/${segments.slice(index + 1).join('/')}" would never match. Make "${segment}" the last segment.`
  }

  return undefined
}

/**
 * Refuses a template that could never match, or that would lose a parameter.
 *
 * @param key The key group the route is being added to.
 * @param path The template as written.
 * @param segments Segments of the template.
 * @throws {Error} With the template and the correction.
 */
export function checkTemplate(key: string, path: string, segments: string[]): void {
  const names = new Set<string>()

  for (let i = 0; i < segments.length; i++) {
    const mistake = findMistake(segments, i, names)
    if (mistake) throw new Error(`[Reminist] Cannot add ${key} "${path}": ${mistake}`)
  }
}
