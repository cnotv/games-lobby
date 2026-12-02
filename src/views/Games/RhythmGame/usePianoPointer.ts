import { PIANO_BLACK_KEY_HEIGHT_RATIO } from './config'
import { getPianoKeyboardTop } from './drawPianoFrame'
import { buildPianoKeys, findPianoKeyAt } from './pianoKeyboard'
import type { PianoRange } from './types'

type PianoPointerDeps = {
  readRange: () => PianoRange
  pressKey: (midi: number) => void
  releaseKey: (midi: number) => void
}

/**
 * Plays the drawn keyboard with a mouse or with fingers, several at once.
 * @param deps - The keyboard on screen and the key actions
 * @returns The canvas's pointer handlers
 */
export const usePianoPointer = (deps: PianoPointerDeps) => {
  const keysByPointer = new Map<number, number>()

  const pressAt = (event: PointerEvent): void => {
    const canvas = event.currentTarget as HTMLCanvasElement
    const { left, top, width, height } = canvas.getBoundingClientRect()
    const keyboardTop = getPianoKeyboardTop(height)
    const depth = (event.clientY - top - keyboardTop) / (height - keyboardTop)
    const key = findPianoKeyAt(
      buildPianoKeys(deps.readRange(), width),
      event.clientX - left,
      depth >= 0 && depth < PIANO_BLACK_KEY_HEIGHT_RATIO
    )
    if (!key) return
    canvas.setPointerCapture(event.pointerId)
    keysByPointer.set(event.pointerId, key.midi)
    deps.pressKey(key.midi)
  }

  const releasePointer = (event: PointerEvent): void => {
    const midi = keysByPointer.get(event.pointerId)
    if (midi === undefined) return
    keysByPointer.delete(event.pointerId)
    deps.releaseKey(midi)
  }

  return { pressAt, releasePointer }
}
