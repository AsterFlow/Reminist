import { CHAR_ASTERISK, CHAR_COLON, CHAR_OPEN_BRACKET, CHAR_SLASH } from './charCodes'

/** Index of the first character after the leading slash, if there is one. */
export function pathStart(path: string): number {
  return path.charCodeAt(0) === CHAR_SLASH ? 1 : 0
}

/** Index just past the last character, ignoring one trailing slash. */
export function pathEnd(path: string): number {
  const length = path.length
  return length > 1 && path.charCodeAt(length - 1) === CHAR_SLASH ? length - 1 : length
}

/**
 * Splits a path into its segments, ignoring the leading slash and one trailing slash.
 * The root path has no segments.
 */
export function splitPathSegments(path: string): string[] {
  const start = pathStart(path)
  const end   = pathEnd(path)

  return start >= end ? [] : path.substring(start, end).split('/')
}

/**
 * The one spelling of a path: a leading slash and no trailing slash. Templates are stored under it,
 * so `/about`, `/about/` and `about` are the same route.
 */
export function canonicalPath(path: string): string {
  const start = pathStart(path)
  const end   = pathEnd(path)

  if (start === 1 && end === path.length) return path
  return start >= end ? '/' : `/${path.substring(start, end)}`
}

/** Whether a route segment takes a parameter (`:id`, `[id]`, `[[id]]`, `[...slug]`, `[[...slug]]` or `*`). */
export function isParameterSegment(segment: string): boolean {
  const leadingChar = segment.charCodeAt(0)
  return (
    leadingChar === CHAR_COLON ||
    leadingChar === CHAR_ASTERISK ||
    leadingChar === CHAR_OPEN_BRACKET
  )
}
