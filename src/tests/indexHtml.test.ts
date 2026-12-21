import { describe, it, expect } from 'vitest'
import indexHtml from '../../index.html?raw'

describe('index.html', () => {
  // The entry bundle is several megabytes. Without text in the HTML itself nothing paints until
  // it has run, and a slow CI runner then fails Lighthouse with NO_FCP.
  it('paints text before any script runs', () => {
    const appContent = indexHtml.match(/<div id="app">([\S\s]*?)<\/div>/)?.[1] ?? ''
    const appText = appContent.replace(/<[^>]*>/g, '').trim()

    expect(appText).not.toBe('')
  })
})
