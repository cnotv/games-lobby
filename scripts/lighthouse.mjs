#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const isCI = !!process.env.CI
const targetUrl = process.argv[2] ?? 'http://localhost:4173'
const isLocalhost = targetUrl.startsWith('http://localhost')

if (isLocalhost && !existsSync('dist/index.html')) {
  const buildResult = spawnSync('pnpm', ['build-only'], { stdio: 'inherit', shell: false })
  if (buildResult.status !== 0) process.exit(buildResult.status ?? 1)
}

const chromeFlags = isCI ? '--no-sandbox --disable-dev-shm-usage' : ''

const args = [
  'collect',
  `--url=${targetUrl}`,
  `--numberOfRuns=${isCI ? 3 : 1}`,
  '--settings.maxWaitForFcp=30000',
  '--settings.maxWaitForLoad=45000'
]

if (chromeFlags) args.push(`--settings.chromeFlags=${chromeFlags}`)

if (isLocalhost) {
  args.push('--startServerCommand=pnpm preview')
  args.push('--startServerReadyPattern=http://localhost')
}

// A shared CI runner sometimes fails to paint in time (NO_FCP), and lhci stops at the first failed
// run. The same build passes on a second try, so retry instead of failing the deploy.
const maxAttempts = isCI ? 3 : 1

const collectWithRetries = (attemptsLeft) => {
  const status =
    spawnSync('node_modules/.bin/lhci', args, { stdio: 'inherit', shell: false }).status ?? 1
  return status === 0 || attemptsLeft <= 1 ? status : collectWithRetries(attemptsLeft - 1)
}

process.exit(collectWithRetries(maxAttempts))
