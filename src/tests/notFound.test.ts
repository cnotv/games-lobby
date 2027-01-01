// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const readPublicFile = (name: string): string =>
  readFileSync(new URL(`../../public/${name}`, import.meta.url), 'utf-8')

describe('not-found page', () => {
  it('keeps the not-found page out of search results and off third party hosts', () => {
    // Arrange, Act
    const page = readPublicFile('404.html')

    // Assert
    expect(page).toContain('<html lang="en">')
    expect(page).toContain('<meta name="robots" content="noindex" />')
    expect(page).not.toMatch(/https?:\/\/(?!cnotv\.xyz)/)
  })

  it('tells crawlers the crawl rules, with the not-found page left out', () => {
    // Arrange, Act
    const robots = readPublicFile('robots.txt')

    // Assert
    expect(robots).toContain('User-agent: *')
    expect(robots).toContain('Disallow: /404.html')
  })
})
