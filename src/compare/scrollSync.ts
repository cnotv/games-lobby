import type { ScrollPosition } from './types'

const SCROLLING_OVERFLOW = /auto|scroll|overlay/

const describeElement = (element: Element): string =>
  [element.tagName, element.id, ...[...element.classList].sort()].join('.')

const isScrollable = (element: Element): boolean => {
  const overflows =
    element.scrollHeight > element.clientHeight || element.scrollWidth > element.clientWidth
  const style = overflows ? element.ownerDocument.defaultView?.getComputedStyle(element) : undefined
  return style !== undefined && SCROLLING_OVERFLOW.test(`${style.overflowX} ${style.overflowY}`)
}

const listScrollable = (page: Document): Element[] =>
  [...page.querySelectorAll('body *')].filter(isScrollable)

/**
 * Finds the element of the other page that plays the same part as this one.
 * @param element The element that was scrolled.
 * @param otherPage The page to look in.
 * @returns The one with the same name and classes, else the one at the same place in the order of
 * scrolling elements, else undefined.
 */
export const findCounterpart = (element: Element, otherPage: Document): Element | undefined => {
  const page = element.ownerDocument
  if (element === page.scrollingElement) return otherPage.scrollingElement ?? undefined
  const own = listScrollable(page)
  const others = listScrollable(otherPage)
  const description = describeElement(element)
  const isAlike = (candidate: Element): boolean => describeElement(candidate) === description
  return (
    others.filter(isAlike)[own.filter(isAlike).indexOf(element)] ?? others[own.indexOf(element)]
  )
}

const readPosition = (element: Element): ScrollPosition => ({
  left: element.scrollLeft,
  top: element.scrollTop
})

// Browsers round a position to the screen's pixels, so an exact comparison would miss.
const isSamePosition = (first: ScrollPosition, second: ScrollPosition): boolean =>
  Math.abs(first.left - second.left) < 1 && Math.abs(first.top - second.top) < 1

/**
 * Keeps two pages, and the scrolling elements inside them, at the same scroll position.
 * @param first One page.
 * @param second The other page.
 * @returns A function that lets the pages scroll on their own again.
 */
export const linkScroll = (first: Document, second: Document): (() => void) => {
  const counterparts = new WeakMap<Element, Element>()
  // Moving a page makes it report a scroll too. Without this, the shorter page would answer with
  // its last position and pull the longer one back up.
  const movedByLink = new WeakMap<Element, ScrollPosition>()

  const lookUpCounterpart = (element: Element, otherPage: Document): Element | undefined => {
    const known = counterparts.get(element)
    if (known?.isConnected) return known
    const found = findCounterpart(element, otherPage)
    if (found) counterparts.set(element, found)
    return found
  }

  const follow = (element: Element, otherPage: Document): void => {
    const position = readPosition(element)
    const expected = movedByLink.get(element)
    movedByLink.delete(element)
    if (expected && isSamePosition(expected, position)) return
    const counterpart = lookUpCounterpart(element, otherPage)
    if (!counterpart) return
    const previous = readPosition(counterpart)
    counterpart.scrollTo({ ...position, behavior: 'instant' })
    const reached = readPosition(counterpart)
    if (!isSamePosition(previous, reached)) movedByLink.set(counterpart, reached)
  }

  const listen = (page: Document, otherPage: Document): (() => void) => {
    const onScroll = ({ target }: Event): void => {
      const element = target === page ? page.scrollingElement : (target as Element | null)
      if (element) follow(element, otherPage)
    }
    // A scroll inside an element does not bubble, so it is caught on the way down.
    page.addEventListener('scroll', onScroll, { capture: true, passive: true })
    return () => page.removeEventListener('scroll', onScroll, { capture: true })
  }

  const unlinkFirst = listen(first, second)
  const unlinkSecond = listen(second, first)
  return () => {
    unlinkFirst()
    unlinkSecond()
  }
}
