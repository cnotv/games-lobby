import { restoreAddress, toLiveUrl } from './liveRequest'
import type { WorkerScope } from './types'

// A browser lets a page scroll another one only when both have the same address. This worker
// serves the live site on the preview's address. It controls only pages opened under its own
// folder, and keeps controlling them after they change their address, so the pull request's
// pages never pass through here.
const worker = globalThis as unknown as WorkerScope

// A response knows the address it came from, and a script would load its imports from there. They
// would count as other files than the same ones asked for by the page, and the app would start twice.
const forgetAddress = ({ body, status, statusText, headers }: Response): Response =>
  new Response(body, { status, statusText, headers })

const openLivePage = async (url: string): Promise<Response> => {
  const response = await fetch(url)
  const type = response.headers.get('content-type') ?? ''
  if (!type.includes('text/html')) return forgetAddress(response)
  return new Response(restoreAddress(await response.text()), {
    status: response.status,
    headers: { 'content-type': type }
  })
}

const readLiveFile = async (url: string, request: Request): Promise<Response> =>
  forgetAddress(
    await fetch(url, { method: request.method, headers: request.headers, signal: request.signal })
  )

const refuseToWrite = async (): Promise<Response> =>
  new Response('The before view only reads from the live site.', { status: 405 })

worker.addEventListener('install', () => {
  void worker.skipWaiting()
})

worker.addEventListener('fetch', (event) => {
  const { request } = event
  const url = toLiveUrl(request.url, worker.registration.scope)
  if (url === undefined) return
  if (request.mode === 'navigate') event.respondWith(openLivePage(url))
  else if (['GET', 'HEAD'].includes(request.method)) event.respondWith(readLiveFile(url, request))
  else event.respondWith(refuseToWrite())
})
