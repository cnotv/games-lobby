import { describe, expect, it } from 'vitest'
import { restoreAddress, toLiveUrl } from './liveRequest'

const SCOPE = 'https://preview.test/__compare/'

describe('toLiveUrl', () => {
  it.each([
    ['a page', '/__compare/before/games/Wordle?room=1', '/__compare/live/games/Wordle?room=1'],
    ['the home page', '/__compare/before/', '/__compare/live/'],
    ['a file of a live page', '/assets/entry.js', '/__compare/live/assets/entry.js'],
    ['the comparison itself', '/__compare/index.js', undefined]
  ])('maps %s', (_name, path, expected) => {
    const url = toLiveUrl(`https://preview.test${path}`, SCOPE)
    expect(url).toBe(expected && `https://preview.test${expected}`)
  })

  it('leaves other sites alone', () => {
    expect(toLiveUrl('https://fonts.test/font.woff2', SCOPE)).toBeUndefined()
  })
})

describe('restoreAddress', () => {
  it.each([
    [
      '<html><head lang="en"><script src="/a.js"></script></head></html>',
      /<head lang="en"><script>history/
    ],
    ['<p>No head</p>', /^<script>history.*<p>No head<\/p>$/]
  ])('puts its script before any other in %s', (html, expected) => {
    expect(restoreAddress(html)).toMatch(expected)
  })
})
