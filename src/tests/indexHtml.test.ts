import { describe, it, expect } from 'vitest'
import indexHtml from '../../index.html?raw'

describe('index.html', () => {
  // The entry bundle is several megabytes. Without text in the HTML itself nothing paints until
  // it has run, and a slow CI runner then fails Lighthouse with NO_FCP.
  it('paints text before any script runs', () => {
    const page = new DOMParser().parseFromString(indexHtml, 'text/html')

    const appText = page.getElementById('app')?.textContent?.trim() ?? ''

    expect(appText).not.toBe('')
  })
})
