import { beforeEach, describe, expect, it } from 'vitest'
import { findCounterpart, linkScroll } from './scrollSync'

const PAGE_HEIGHT = 100

// jsdom has no layout, so each element gets its height, and a position limited by it.
const giveHeight = (element: Element, height: number): void => {
  let top = 0
  Object.defineProperties(element, {
    clientHeight: { value: PAGE_HEIGHT },
    scrollHeight: { value: height },
    scrollTop: { get: () => top },
    scrollTo: {
      value: (position: { top?: number }) => {
        const next = Math.min(position.top ?? 0, height - PAGE_HEIGHT)
        if (next === top) return
        top = next
        const isPage = element === element.ownerDocument.scrollingElement
        const target = isPage ? element.ownerDocument : element
        // Browsers report a scroll later, not while the position is being set.
        queueMicrotask(() => target.dispatchEvent(new Event('scroll')))
      }
    }
  })
}

const reportScrolls = (): Promise<void> => new Promise((resolve) => setTimeout(resolve))

const createPage = (body: string, heights: Record<string, number>): Document => {
  const frame = document.createElement('iframe')
  document.body.append(frame)
  const page = frame.contentDocument as Document
  page.body.innerHTML = body
  Object.defineProperty(page, 'scrollingElement', { value: page.documentElement })
  Object.entries(heights).forEach(([selector, height]) =>
    giveHeight(page.querySelector(selector) as Element, height)
  )
  return page
}

const LIST = '<div class="list" style="overflow-y: auto"></div>'
const CHAT = '<div class="chat" style="overflow-y: auto"></div>'

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('linkScroll', () => {
  it.each(['html', '.list'])('moves the other page with %s, both ways', async (selector) => {
    const pages = [1, 2].map(() => createPage(LIST, { html: 1000, '.list': 1000 }))
    const [first, second] = pages.map((page) => page.querySelector(selector) as Element)
    linkScroll(pages[0], pages[1])

    first.scrollTo({ top: 300 })
    await reportScrolls()
    expect(second.scrollTop).toBe(300)
    second.scrollTo({ top: 50 })
    await reportScrolls()
    expect(first.scrollTop).toBe(50)
  })

  it('does not let a shorter page pull the longer one back', async () => {
    const long = createPage('', { html: 1000 })
    const short = createPage('', { html: 400 })
    linkScroll(long, short)

    long.documentElement.scrollTo({ top: 800 })
    await reportScrolls()

    expect(short.documentElement.scrollTop).toBe(300)
    expect(long.documentElement.scrollTop).toBe(800)
  })

  it('stops once unlinked', async () => {
    const [first, second] = [1, 2].map(() => createPage('', { html: 1000 }))
    linkScroll(first, second)()

    first.documentElement.scrollTo({ top: 300 })
    await reportScrolls()

    expect(second.documentElement.scrollTop).toBe(0)
  })
})

describe('findCounterpart', () => {
  it.each([
    ['the same classes', CHAT + LIST, { '.chat': 500, '.list': 500 }, '.list'],
    ['the same place when its classes changed', CHAT, { '.chat': 500 }, '.chat'],
    ['nothing when the other page has none', '', {}, undefined]
  ])('finds %s', (_name, body, heights, expected) => {
    const page = createPage(LIST, { '.list': 500 })
    const other = createPage(body, heights as Record<string, number>)

    const counterpart = findCounterpart(page.querySelector('.list') as Element, other)

    expect(counterpart).toBe(expected ? other.querySelector(expected) : undefined)
  })
})
