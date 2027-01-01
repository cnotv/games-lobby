/**
 * Says where the live site's copy of a requested file can be read, on the preview's own address.
 * @param requestUrl The address the page asked for.
 * @param scope The address the comparison is served from, ending in a slash.
 * @returns The address of the live copy, or undefined when the request is not for the live site.
 */
export const toLiveUrl = (requestUrl: string, scope: string): string | undefined => {
  const url = new URL(requestUrl)
  const { origin, pathname: base } = new URL(scope)
  if (url.origin !== origin) return undefined
  const beforeBase = `${base}before/`
  const isBeforePage = url.pathname.startsWith(beforeBase)
  if (!isBeforePage && url.pathname.startsWith(base)) return undefined
  const path = isBeforePage ? url.pathname.slice(beforeBase.length - 1) : url.pathname
  return `${origin}${base}live${path}${url.search}`
}

/**
 * Gives a live page its real address back before any of its own scripts run, so its router opens
 * the right view.
 * @param html The live page.
 * @returns The page with the extra script at the start of its head.
 */
export const restoreAddress = (html: string): string => {
  const script =
    "<script>history.replaceState(history.state,'',location.href.replace('/__compare/before/','/'))</script>"
  // Never in front of the doctype, or the browser falls back to its old way of laying out a page.
  const start = /<head(?:\s[^>]*)?>/i.exec(html) ?? /^\s*(?:<!doctype[^>]*>)?/i.exec(html)
  const position = start ? start.index + start[0].length : 0
  return `${html.slice(0, position)}${script}${html.slice(position)}`
}
