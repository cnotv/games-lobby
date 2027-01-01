import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import wasm from 'vite-plugin-wasm'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { sentryVitePlugin } from '@sentry/vite-plugin'
import { VitePWA } from 'vite-plugin-pwa'

// The leading dot allows cnotv.xyz and every subdomain, since `vite preview` (local `pnpm host`
// only, production runs Caddy) rejects any Host header it does not list.
const allowedHosts = ['.cnotv.xyz']

// The device orientation and fullscreen APIs only work in a secure context, so reaching the
// dev server from a phone over the LAN needs HTTPS. Opt in with VITE_HTTPS=1 (pnpm dev:mobile)
// rather than always, since the self-signed certificate costs a browser warning on every start.
const useHttps = process.env.VITE_HTTPS === '1'

// The Docker build passes these as build secrets. Without all three the maps are not uploaded,
// so a local build still works; the Dockerfile deletes the maps either way.
const sentryUploadEnabled = Boolean(
  process.env.SENTRY_AUTH_TOKEN && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT
)
if (!sentryUploadEnabled && process.argv.includes('build')) {
  process.stderr.write(
    'Sentry source maps not uploaded: SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT must all be set\n'
  )
}

// https://vitejs.dev/config/
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [
    vue(),
    wasm(),
    ...(useHttps ? [basicSsl()] : []),
    // Makes the site installable, which is how an iPhone gets fullscreen. The precache holds only
    // the shell; the hashed chunks are cached as they are first used, since the 3D and Strudel
    // chunks are far too large to download up front for a game the player may never open.
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'cnotv games',
        short_name: 'cnotv games',
        description: 'Multiplayer games to play with friends in the browser.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#fff6ea',
        theme_color: '#4a9a88',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['index.html', 'assets/entry-*.js', 'assets/*.css'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/assets\//, /^\/__compare\//],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'hashed-assets',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 }
            }
          }
        ]
      }
    }),
    // Reads SENTRY_AUTH_TOKEN, SENTRY_ORG and SENTRY_PROJECT from the environment itself
    ...(sentryUploadEnabled
      ? [
          sentryVitePlugin({
            release: { name: process.env.VITE_SENTRY_RELEASE },
            sourcemaps: { filesToDeleteAfterUpload: ['./dist/**/*.map'] },
            telemetry: false,
            // A Sentry outage or a wrong token should not stop a deploy
            errorHandler: (error) =>
              process.stderr.write(`Sentry upload failed: ${error.message}\n`)
          })
        ]
      : [])
  ],
  resolve: {
    alias: [
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
      // strudel-flow ships its stylesheet but does not export it, and the editor loads the package
      // lazily without importing the styles, so the nodes render unstyled and invisible.
      {
        find: '@webgamekit/strudel-flow/style.css',
        replacement: fileURLToPath(
          new URL('./node_modules/@webgamekit/strudel-flow/dist/style.css', import.meta.url)
        )
      }
    ],
    dedupe: ['three']
  },
  css: {
    preprocessorOptions: {
      // Use Dart Sass's modern compiler API; the default legacy JS API is
      // deprecated (https://sass-lang.com/d/legacy-js-api) and removed in Sass 2.
      scss: {
        api: 'modern-compiler'
      }
    }
  },
  worker: {
    // Vite's default worker format is `iife`, which cannot code-split and so would inline
    // the HEIF decoder into the converter worker for everyone. ES workers let it stay a
    // separate chunk, fetched only when a HEIF file actually turns up.
    format: 'es'
  },
  build: {
    target: 'esnext',
    sourcemap: true,
    rollupOptions: {
      // A name of its own lets .size-limit.json hold the entry to a budget; lazy chunks are index-*
      // as well.
      output: { entryFileNames: 'assets/entry-[hash].js' }
    }
  },
  optimizeDeps: {
    exclude: ['@dimforge/rapier3d-compat', 'trystero', 'trystero/nostr', '@webgamekit/bass-midi']
  },
  server: {
    allowedHosts
  },
  preview: {
    allowedHosts
  }
})
