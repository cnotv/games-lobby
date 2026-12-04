// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { discoverRoutes } from '../../scripts/routes.mjs'

describe('sitemap', () => {
  it('lists the root and every game path, and nothing else', () => {
    const sitemap = readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf-8')
    const listed = [...sitemap.matchAll(/<loc>https:\/\/games\.cnotv\.xyz([^<]*)<\/loc>/g)].map(
      (match) => match[1]
    )
    const games = discoverRoutes()
      .map(({ path }: { path: string }) => path)
      .filter((path: string) => path !== '/games/Lobby')

    expect(listed.sort()).toEqual(['/', ...games].sort())
  })
})
