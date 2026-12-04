import { describe, it, expect } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { routes } from '@/router/routes'
import { GAME_TYPES } from '@/types/lobby'

const router = createRouter({ history: createMemoryHistory(), routes })

describe('game paths', () => {
  it.each([...GAME_TYPES])('/games/%s opens that game inside the lobby', (game) => {
    const resolved = router.resolve(`/games/${game}?room=abc`)

    expect(resolved.meta.game).toBe(game)
    expect(resolved.matched[0].components?.default).toBe(
      router.resolve('/').matched[0].components?.default
    )
  })

  it('sends the old lobby address to the root', async () => {
    await router.push('/games/Lobby')

    expect(router.currentRoute.value.path).toBe('/')
  })
})
