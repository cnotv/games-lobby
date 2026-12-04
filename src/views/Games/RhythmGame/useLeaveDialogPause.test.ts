import { describe, expect, it } from 'vitest'
import { useLeaveDialogPause } from './useLeaveDialogPause'

const setup = (isPlaying = true) => {
  const round = { isPaused: false }
  const handle = useLeaveDialogPause(
    () => isPlaying,
    () => round.isPaused,
    () => (round.isPaused = !round.isPaused)
  )
  return { round, handle }
}

describe('useLeaveDialogPause', () => {
  it('pauses while the dialog is open and carries on when it closes', () => {
    const { round, handle } = setup()
    handle(true)
    expect(round.isPaused).toBe(true)
    handle(false)
    expect(round.isPaused).toBe(false)
  })

  it('leaves a round the player had paused still paused', () => {
    const { round, handle } = setup()
    round.isPaused = true
    handle(true)
    handle(false)
    expect(round.isPaused).toBe(true)
  })

  it('waits for the last of two dialogs to close', () => {
    const { round, handle } = setup()
    handle(true)
    handle(true)
    handle(false)
    expect(round.isPaused).toBe(true)
    handle(false)
    expect(round.isPaused).toBe(false)
  })

  it('does nothing outside a round', () => {
    const { round, handle } = setup(false)
    handle(true)
    expect(round.isPaused).toBe(false)
  })
})
