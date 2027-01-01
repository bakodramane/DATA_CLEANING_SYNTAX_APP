/**
 * Makes user text safe inside a one-line comment in all four languages: no line
 * breaks, no block-comment or Stata continuation markers, and no Stata macro
 * quote.
 */
export function sanitizeCommentText(value: string): string {
  return (
    value
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')
      .replace(/\/(?=[*/])|\*(?=\/)/g, '$& ')
      .replaceAll('`', "'")
  )
}
