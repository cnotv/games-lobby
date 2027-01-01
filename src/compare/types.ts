export type ScrollPosition = { left: number; top: number }

/** The part of a service worker's global scope that TypeScript's DOM library leaves out. */
export type WorkerScope = {
  registration: { scope: string }
  skipWaiting: () => Promise<void>
  addEventListener: {
    (type: 'install', listener: () => void): void
    (type: 'fetch', listener: (event: WorkerFetchEvent) => void): void
  }
}

type WorkerFetchEvent = {
  request: Request
  respondWith: (response: Promise<Response>) => void
}
