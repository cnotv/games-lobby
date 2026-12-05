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
    const resumedAtCycle = cyclist.now()
    playFor(1)

    // Assert: neither the lookahead nor the 60 s hold is skipped, then half a cycle a second
    expect(Math.abs(resumedAtCycle - heldAtCycle)).toBeLessThan(0.005)
    expect(cyclist.now() - resumedAtCycle).toBeCloseTo(0.5, 1)
  })
})
