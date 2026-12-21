import { describe, it, expect } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '@/router/routes'
import { GAME_TYPES } from '@/types/lobby'

// A link is opened from outside, so each of those cases starts with a router that is nowhere yet.
const freshRouter = () => createRouter({ history: createMemoryHistory(), routes })
const router = freshRouter()

describe('game paths', () => {
  it.each([...GAME_TYPES])('/games/%s opens that game inside the lobby', (game) => {
    const resolved = router.resolve(`/games/${game}?room=abc`)

    expect(resolved.meta.game).toBe(game)
    expect(resolved.matched[0].components?.default).toBe(
      router.resolve('/').matched[0].components?.default
    )
  })

  // The first push loads the lazy lobby view and everything it imports, which outlasts the default
  // 5s when the whole suite runs in parallel.
  it('sends the old lobby address to the root', async () => {
    await router.push('/games/Lobby')

    expect(router.currentRoute.value.path).toBe('/')
  }, 30000)

  it.each([...GAME_TYPES])('sends the old /?game=%s link to the game path', async (game) => {
    const router = freshRouter()
    await router.push(`/?game=${game}&room=abc`)

    expect(router.currentRoute.value.fullPath).toBe(`/games/${game}?room=abc`)
  })

  it('stays in the lobby for an old link to a game that is gone', async () => {
    const router = freshRouter()
    await router.push('/?game=MazeGame')

    expect(router.currentRoute.value.path).toBe('/')
  })
})
