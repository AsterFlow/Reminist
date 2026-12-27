import type { AnyNode } from '../controllers/Node'
import { NodeType } from '../types/node'
import { CHAR_SLASH } from './charCodes'
import { isParameterSegment } from './path'

/** Letters with a place in `Edge.children`. The others, which are rare in a path, go to `Edge.others`. */
const LISTED_CODES = 128

/** From this size on, comparing a cut of the path is faster than comparing letter by letter. */
const LONG_TEXT = 9

/** A piece of route text without parameters. Routes that begin with the same letters share their first edges. */
export class Edge {
  /** The node of the route that ends here. */
  leaf: AnyNode | null = null
  /** The optional parameter that a path may leave out by ending here. */
  optional: AnyNode | null = null
  /** The parameter that starts here. */
  slot: Slot | null = null
  /** First letter of `child`; -1 while there is none. Most edges have a single child, found without a list. */
  code = -1
  child: Edge | null = null
  /** Every child by its first letter, made when there is a second one. */
  children: (Edge | null)[] | null = null
  others: Map<number, Edge> | null = null

  constructor(public text: string, public size: number = text.length) {}
}

/** The place of a parameter. */
class Slot {
  /** The node of the route that ends with this parameter. */
  leaf: AnyNode | null = null
  /** The node of a parameter that takes the rest of the path. Nothing comes after it. */
  rest: AnyNode | null = null
  /** What follows the parameter: an edge without text, whose children start with a slash. */
  next: Edge | null = null
}

function childOf(edge: Edge, code: number): Edge | null {
  if (edge.code === code) return edge.child
  if (edge.children === null) return null
  return (code < LISTED_CODES ? edge.children[code] : edge.others?.get(code)) ?? null
}

function childrenOf(edge: Edge): Edge[] {
  if (edge.children === null) return edge.child ? [edge.child] : []
  return [...edge.children.filter((child) => child !== null), ...edge.others?.values() ?? []]
}

/** Puts `child` under `edge`, in place of the child with the same first letter. */
function link(edge: Edge, child: Edge): void {
  const code = child.text.charCodeAt(0)
  if (edge.code === -1 || edge.code === code) {
    edge.code  = code
    edge.child = child
    if (edge.children === null) return
  }

  if (edge.children === null) {
    edge.children = new Array<Edge | null>(LISTED_CODES).fill(null)
    if (edge.child) link(edge, edge.child)
  }
  if (code < LISTED_CODES) edge.children[code] = child
  else (edge.others ??= new Map()).set(code, child)
}

function unlink(edge: Edge, child: Edge): void {
  const left = childrenOf(edge).filter((other) => other !== child)
  edge.code     = -1
  edge.child    = null
  edge.children = null
  edge.others   = null
  for (const other of left) link(edge, other)
}

/** Finds the edge where `text` ends, and makes or splits edges on the way. */
function grow(from: Edge, text: string): Edge {
  let edge = from
  let at   = 0
  while (at < text.length) {
    const child = childOf(edge, text.charCodeAt(at))
    if (!child) {
      const added = new Edge(text.substring(at))
      link(edge, added)
      return added
    }

    let shared = 1
    while (shared < child.size && at + shared < text.length && child.text.charCodeAt(shared) === text.charCodeAt(at + shared)) shared++

    if (shared === child.size) edge = child
    else {
      const middle = new Edge(child.text.substring(0, shared))
      child.text = child.text.substring(shared)
      child.size = child.text.length
      link(middle, child)
      link(edge, middle)
      edge = middle
    }
    at += shared
  }
  return edge
}

/** Adds a route. `node` is its last node. */
export function plant(root: Edge, segments: readonly string[], node: AnyNode): void {
  let edge = root
  let slot: Slot | null = null
  let text = ''

  for (const [i, segment] of segments.entries()) {
    const isLast = i === segments.length - 1

    if (!isParameterSegment(segment)) {
      text += i === 0 ? segment : `/${segment}`
      continue
    }

    if (slot) edge = slot.next ??= new Edge('')
    if (isLast && (node.type === NodeType.OptionalDynamic || node.type === NodeType.OptionalCatchAll)) {
      grow(edge, text).optional = node
    }

    edge = grow(edge, i === 0 ? '' : `${text}/`)
    slot = edge.slot ??= new Slot()
    text = ''
    if (isLast && node.type !== NodeType.Dynamic && node.type !== NodeType.OptionalDynamic) {
      slot.rest = node
      return
    }
  }

  if (slot && text === '') slot.leaf = node
  else grow(slot ? slot.next ??= new Edge('') : edge, text).leaf = node
}

/** Removes `node` from the tree, with every edge that only led to it. */
export function uproot(root: Edge, segments: readonly string[], node: AnyNode): void {
  const route = segments.join('/')
  const trail: Edge[] = []

  let next: Edge | null = root
  for (let at = 0; next;) {
    const edge: Edge = next
    trail.push(edge)
    next = null
    if (edge.leaf === node) edge.leaf = null
    if (edge.optional === node) edge.optional = null

    const { slot } = edge
    if (slot && isParameterSegment(route.substring(at, at + 1))) {
      if (slot.leaf === node) slot.leaf = null
      if (slot.rest === node) slot.rest = null
      at = route.indexOf('/', at)
      if (at !== -1) next = slot.next
      continue
    }

    const child = at < route.length ? childOf(edge, route.charCodeAt(at)) : null
    if (child && route.startsWith(child.text, at)) {
      at  += child.size
      next = child
    }
  }

  for (let edge = trail.pop(); edge; edge = trail.pop()) {
    if (edge.slot && !edge.slot.leaf && !edge.slot.rest && !edge.slot.next) edge.slot = null

    const parent = trail.at(-1)
    if (!parent || edge.leaf || edge.optional || edge.slot || edge.code !== -1) continue
    if (parent.slot?.next === edge) parent.slot.next = null
    else unlink(parent, edge)
  }
}

/** Where the values of the last search are in its path. A search never runs inside another one, so all share them. */
// They begin with room for more values than a route usually has, so a search does not make them grow.
export const starts: number[] = new Array<number>(64).fill(0)
export const ends: number[]   = new Array<number>(64).fill(0)

// The parameters that the current search passed by, to go back to when the text did not lead to a route.
const passedSlots: Slot[]   = []
const passedAt: number[]    = []
const passedCount: number[] = []

/**
 * Finds the node of the route for `path`, between `start` and `end`, and writes the place of each
 * value to `starts` and `ends`. Text wins over a parameter in the same place.
 */
export function search(root: Edge, path: string, start: number, end: number): AnyNode | null {
  let edge   = root
  let at     = start
  let count  = 0
  let passed = 0

  for (;;) {
    let slot: Slot | null = null

    if (at === end) {
      if (edge.leaf !== null) return edge.leaf
      if (edge.optional !== null) {
        starts[count] = end
        ends[count]   = end
        return edge.optional
      }
    } else {
      slot = edge.slot
      const child = childOf(edge, path.charCodeAt(at))
      if (child !== null) {
        const { text, size } = child
        const after = at + size
        let same = after <= end
        if (same) {
          if (size < LONG_TEXT) {
            // The first letter is already known to be the same.
            for (let i = 1; i < size; i++) {
              if (text.charCodeAt(i) !== path.charCodeAt(at + i)) {
                same = false
                break
              }
            }
          } else same = path.substring(at, after) === text
        }

        if (same) {
          if (slot !== null) {
            passedSlots[passed] = slot
            passedAt[passed]    = at
            passedCount[passed] = count
            passed++
          }
          edge = child
          at   = after
          continue
        }
      }
    }

    for (;;) {
      if (slot === null) {
        if (passed === 0) return null
        passed--
        slot  = passedSlots[passed] ?? null
        at    = passedAt[passed] ?? 0
        count = passedCount[passed] ?? 0
        if (slot === null) return null
      }

      // A parameter never takes an empty segment (`//`), and the value of one that takes the rest
      // of the path never starts with a slash.
      if (slot.rest !== null) {
        if (path.charCodeAt(at) !== CHAR_SLASH) {
          starts[count] = at
          ends[count]   = end
          return slot.rest
        }
      } else {
        const slash = path.indexOf('/', at)
        if (slash !== at) {
          starts[count] = at
          if (slash === -1 || slash >= end) {
            ends[count] = end
            if (slot.leaf !== null) return slot.leaf
            if (slot.next !== null && slot.next.optional !== null) {
              starts[count + 1] = end
              ends[count + 1]   = end
              return slot.next.optional
            }
          } else if (slot.next !== null) {
            ends[count++] = slash
            edge = slot.next
            at   = slash
            break
          }
        }
      }
      slot = null
    }
  }
}
