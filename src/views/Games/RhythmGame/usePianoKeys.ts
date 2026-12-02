import { getPianoLane } from './pianoKeyboard'
import type { RgLane } from './config'

type PianoKeyDeps = {
  onPress: (lane: RgLane) => void
  onRelease: (lane: RgLane) => void
}

/**
 * Keeps which piano keys are down, from a MIDI keyboard or a finger on the screen.
 * @param deps - What a note name going down and coming up does to the round
 * @returns The held keys and the key actions
 */
export const usePianoKeys = (deps: PianoKeyDeps) => {
  const heldKeys = new Set<number>()

  const pressKey = (midi: number): void => {
    heldKeys.add(midi)
    deps.onPress(getPianoLane(midi))
  }

  const releaseKey = (midi: number): void => {
    if (!heldKeys.delete(midi)) return
    const lane = getPianoLane(midi)
    if (![...heldKeys].some((held) => getPianoLane(held) === lane)) deps.onRelease(lane)
  }

  return { heldKeys, pressKey, releaseKey }
}
