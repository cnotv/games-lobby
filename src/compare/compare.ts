import { linkScroll } from './scrollSync'
import { startSlider } from './slider'

const BASE = import.meta.env.BASE_URL
const BEFORE_BASE = `${BASE}before`
const ADDRESS_CHECK_MILLISECONDS = 250

const find = <ElementType extends HTMLElement>(id: string): ElementType => {
  const element = document.querySelector<ElementType>(`#${id}`)
  if (!element) throw new Error(`#${id} is missing`)
  return element
}

const beforeFrame = find<HTMLIFrameElement>('before')
const afterFrame = find<HTMLIFrameElement>('after')
const addressForm = find<HTMLFormElement>('address-form')
const addressInput = find<HTMLInputElement>('address')
const notice = find('notice')

const readPath = (frame: HTMLIFrameElement): string => {
  const { pathname, search, hash } = frame.contentWindow?.location ?? window.location
  return `${pathname}${search}${hash}`
}

// Replacing keeps the iframes out of the browser's history, where each would need its own "back".
const openPath = (frame: HTMLIFrameElement, path: string): void =>
  frame.contentWindow?.location.replace(frame === beforeFrame ? `${BEFORE_BASE}${path}` : path)

// Resolved against this site, so an address such as //other.example stays on it.
const cleanPath = (path: string): string => {
  const { pathname, search, hash } = new URL(
    `${window.location.origin}/${path.replace(/^\/+/, '')}`
  )
  return `${pathname}${search}${hash}`
}

const isLivePage = (frame: HTMLIFrameElement): boolean =>
  frame.contentWindow?.navigator.serviceWorker.controller?.scriptURL.endsWith(`${BASE}worker.js`) ??
  false

const startComparison = (firstPath: string): void => {
  let sharedPath = firstPath
  let usedFrame: HTMLIFrameElement | undefined
  let unlinkScroll = (): void => {}

  const showPath = (path: string): void => {
    sharedPath = path
    addressInput.value = path
    window.history.replaceState(null, '', `${BASE}?path=${encodeURIComponent(path)}`)
  }

  const openInBoth = (path: string): void => {
    usedFrame = undefined
    showPath(path)
    openPath(beforeFrame, path)
    openPath(afterFrame, path)
  }

  const connect = (frame: HTMLIFrameElement): void => {
    const markUsed = (): void => {
      usedFrame = frame
    }
    frame.contentWindow?.addEventListener('pointerdown', markUsed, { capture: true })
    frame.contentWindow?.addEventListener('keydown', markUsed, { capture: true })
    unlinkScroll()
    if (beforeFrame.contentDocument && afterFrame.contentDocument) {
      unlinkScroll = linkScroll(beforeFrame.contentDocument, afterFrame.contentDocument)
    }
  }

  afterFrame.addEventListener('load', () => connect(afterFrame))
  beforeFrame.addEventListener('load', () => {
    const path = readPath(beforeFrame)
    const isMissing = path.startsWith(BEFORE_BASE)
    notice.toggleAttribute('hidden', !isMissing)
    // A page that reloads itself asks for its real address, where the pull request answers.
    if (!isMissing && !isLivePage(beforeFrame)) openPath(beforeFrame, path)
    else connect(beforeFrame)
  })

  // Only the version being used leads, so two versions that redirect differently cannot send each
  // other back and forth. An app that changes its address by script reports no event for it.
  setInterval(() => {
    if (!usedFrame) return
    const path = readPath(usedFrame)
    if (path === sharedPath || path.startsWith(BASE) || path === 'blank') return
    showPath(path)
    openPath(usedFrame === beforeFrame ? afterFrame : beforeFrame, path)
  }, ADDRESS_CHECK_MILLISECONDS)

  addressForm.addEventListener('submit', (event) => {
    event.preventDefault()
    openInBoth(cleanPath(addressInput.value))
  })

  openInBoth(firstPath)
}

startSlider(find('stage'), find('handle'))
const firstPath = cleanPath(new URLSearchParams(window.location.search).get('path') ?? '/')
try {
  await navigator.serviceWorker.register(`${BASE}worker.js`, { scope: BASE })
  await navigator.serviceWorker.ready
  startComparison(firstPath)
} catch {
  // Some browsers refuse service workers, such as those built into other apps.
  notice.toggleAttribute('hidden', false)
  openPath(afterFrame, firstPath)
}
