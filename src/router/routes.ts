import type { RouteRecordRaw } from 'vue-router'
import { generatedRoutes } from '@/config/router'
import { GAME_TYPES } from '@/types/lobby'

// One component for the root and every game path, so moving between them keeps the lobby session.
const lobby = () => import('@/views/Games/Lobby/Lobby.vue')

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: lobby,
    // Games used to be picked by `?game=`; links shared back then are still around.
    beforeEnter: ({ query: { game, ...query } }) => {
      const knownGame = GAME_TYPES.find((type) => type === game)
      return knownGame ? { path: `/games/${knownGame}`, query, replace: true } : true
    }
  },
  ...generatedRoutes
    .filter((route) => route !== null)
    .map(({ path, name }) =>
      name === 'Lobby'
        ? { path, redirect: '/' }
        : { path, name, component: lobby, meta: { game: path.split('/').pop() } }
    ),
  { path: '/:pathMatch(.*)*', name: 'NotFound', redirect: '/' }
]
