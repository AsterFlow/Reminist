import type { Node } from '../controllers/Node'
import type { NodeType } from './node'

/** Kind of a single step returned by `traceAdd` and `traceFind`. */
export type ReministStepKind =
  | 'split'
  | 'static-index-store'
  | 'static-index-hit'
  | 'create'
  | 'reuse'
  | 'match-static'
  | 'match-dynamic'
  | 'capture-rest'
  | 'endpoint'
  | 'dead-end'
  | 'backtrack'
  | 'fail'
  | 'conflict'

/**
 * A single step of an insertion or lookup, intended for visualizations.
 * `depth` is the depth of the node the step refers to (root = 0).
 *
 * Going back shows up in `traceFind` as a pair of steps:
 * - `dead-end`: the attempt that was abandoned (same shape as `fail`, but the lookup goes on);
 * - `backtrack`: the return to the node at `depth` (`nodeName`), about to retry `segment` with the
 *   parameter child. Its `params` no longer contain what the abandoned branch collected.
 *
 * `fail` only ever appears as the very last step, when every alternative was exhausted.
 */
export interface ReministStep {
  kind: ReministStepKind
  depth: number
  segment?: string
  segments?: string[]
  nodeName?: string
  nodeType?: NodeType
  params?: Record<string, string>
  message?: string
}

/** Follows a lookup through the trie. */
export interface LookupObserver {
  /** The search moves to `child`, which takes `value` from the path. */
  enter(child: Node<any, any, any>, value: string): void
  /** The search gave up on the last entered child and returned to its parent. */
  leave(): void
  /** Nothing under `node` matches `segment`, or the path ended on a node that is not an endpoint. */
  miss(node: Node<any, any, any>, segment?: string): void
}

/** Follows an insertion through the trie. */
export interface InsertObserver {
  /** The route goes through `node`, which was just created or already existed. */
  enter(node: Node<any, any, any>, created: boolean): void
  /** The route was refused because `existing` already takes the parameter at this level. */
  conflict(existing: Node<any, any, any>, segment: string): void
}
