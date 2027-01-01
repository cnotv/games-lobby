import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'

const root = fileURLToPath(new URL('./src/compare', import.meta.url))

// The before and after page of a pull request's preview. Built apart from the app, so nothing of
// it ends up in the app's bundle or in what its service worker keeps.
export default defineConfig({
  root,
  base: '/__compare/',
  build: {
    target: 'esnext',
    emptyOutDir: true,
    rollupOptions: {
      input: { index: `${root}/index.html`, worker: `${root}/worker.ts` },
      // The browser looks for a service worker at the same address every time.
      output: { entryFileNames: '[name].js' }
    }
  }
})
