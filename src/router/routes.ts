import type { RouteRecordRaw } from 'vue-router'
import { generatedRoutes } from '@/config/router'

// One component for the root and every game path, so moving between them keeps the lobby session.
const lobby = () => import('@/views/Games/Lobby/Lobby.vue')

export const routes: RouteRecordRaw[] = [
  { path: '/', component: lobby },
  ...generatedRoutes
    .filter((route) => route !== null)
    .map(({ path, name }) =>
      name === 'Lobby'
        ? { path, redirect: '/' }
        : { path, name, component: lobby, meta: { game: path.split('/').pop() } }
    ),
  { path: '/:pathMatch(.*)*', name: 'NotFound', redirect: '/' }
]
