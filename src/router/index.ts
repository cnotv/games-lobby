import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'
import { VIEW_META } from '@/config/viewsMeta'
import { updatePageMeta } from '@/utils/pageMeta'

const HOME_TITLE = 'cnotv games'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes
})

// Mirrors `ogImage` in scripts/routes.mjs: the capture written by scripts/capture.mjs
const ogImage = (path: string): string =>
  `${window.location.origin}${import.meta.env.BASE_URL}og${path}.jpg`

// Mirrors the titles and canonical addresses of scripts/generate-route-html.mjs
const getPageTitle = (name: string | null): string =>
  name ? `${name} | ${HOME_TITLE}` : HOME_TITLE

const pageUrl = (path: string): string =>
  `${window.location.origin}${import.meta.env.BASE_URL}${path.slice(1)}`

router.beforeEach((to, _from, next) => {
  const name = typeof to.name === 'string' ? to.name : null
  const title = getPageTitle(name)
  document.title = title

  const viewMeta = name ? VIEW_META[name] : undefined
  updatePageMeta({
    title,
    description: viewMeta?.description,
    image: viewMeta?.image ?? (name ? ogImage(to.path) : undefined),
    url: pageUrl(to.path)
  })

  next()
})

export default router
