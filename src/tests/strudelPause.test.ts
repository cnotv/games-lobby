import { realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'

// The Strudel editor's own copy of the engine: the one a live song plays on, patched in patches/.
const loadCyclist = async () => {
  const editorDirectory = realpathSync('node_modules/@webgamekit/strudel-editor')
  const corePath = join(dirname(dirname(editorDirectory)), '@strudel/core/dist/index.mjs')
  const { Cyclist } = await import(/* @vite-ignore */ pathToFileURL(realpathSync(corePath)).href)
  return Cyclist
}

describe('a paused Strudel song', () => {
  it('resumes where it was held, not where it would have been by then', async () => {
    // Arrange
    const Cyclist = await loadCyclist()
    const time = { now: 10 }
    const ticks: (() => void)[] = []
    const cyclist = new Cyclist({
      getTime: () => time.now,
      onTrigger: () => undefined,
      setInterval: (tick: () => void) => ticks.push(tick),
      clearInterval: () => undefined
    })
    const playFor = (seconds: number): void => {
      Array.from({ length: seconds * 10 }).forEach(() => {
        time.now += 0.1
        ticks.at(-1)?.()
      })
    }
    await cyclist.setPattern({ queryArc: () => [] }, true)
    playFor(4)
    const heldAtCycle = cyclist.now()

    // Act
    cyclist.pause()
    time.now += 60
    await cyclist.start()
    playFor(1)

    // Assert: one second at half a cycle a second, give or take the scheduler's lookahead
    expect(cyclist.now() - heldAtCycle).toBeGreaterThan(0.2)
    expect(cyclist.now() - heldAtCycle).toBeLessThan(1)
  })
})
