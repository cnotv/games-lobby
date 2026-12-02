import {
  HOLD_END_GAP_PX,
  NOTE_HEIGHT,
  NOTE_RADIUS,
  NOTE_SPEED_PX_PER_MS,
  PIANO_BLACK_KEY_HEIGHT_RATIO,
  PIANO_COLORS,
  PIANO_KEYBOARD_HEIGHT_RATIO,
  PIANO_NOTE_NAME_COUNT,
  type RhythmNote
} from './config'
import { formatMidiNoteName } from './midiController'
import { getComboMultiplier } from './rhythmGameUtilities'
import { buildPianoKeys, findShownKey } from './pianoKeyboard'
import type { LaneFlash, PianoKey, PianoRange } from './types'

type PianoFrame = {
  range: PianoRange
  notes: RhythmNote[]
  heldKeys: Set<number>
  flashes: LaneFlash[]
  combo: number
  currentMs: number
}

const NOTE_INSET_PX = 1
const LABEL_MIN_KEY_WIDTH_PX = 18

const drawLabel = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number): void => {
  ctx.fillStyle = PIANO_COLORS.noteText
  ctx.font = 'bold 11px monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
}

const drawCombo = (ctx: CanvasRenderingContext2D, combo: number, keyboardTop: number): void => {
  const multiplier = getComboMultiplier(combo)
  ctx.fillStyle = PIANO_COLORS.whiteKey
  ctx.font = 'bold 14px monospace'
  ctx.textAlign = 'left'
  ctx.fillText(`${combo}x COMBO${multiplier > 1 ? ` (x${multiplier})` : ''}`, 12, keyboardTop - 12)
}

const drawOctaveLines = (ctx: CanvasRenderingContext2D, keys: PianoKey[], bottom: number): void => {
  ctx.fillStyle = PIANO_COLORS.octaveLine
  keys
    .filter((key) => key.midi % PIANO_NOTE_NAME_COUNT === 0)
    .forEach((key) => ctx.fillRect(key.x, 0, 1, bottom))
}

const drawNotes = (
  ctx: CanvasRenderingContext2D,
  keys: PianoKey[],
  keyboardTop: number,
  frame: PianoFrame
): void => {
  frame.notes.forEach((note) => {
    if (note.hit !== undefined && !note.holding) return
    const headY = Math.min(
      keyboardTop - (note.time - frame.currentMs) * NOTE_SPEED_PX_PER_MS,
      keyboardTop
    )
    const tailY =
      keyboardTop - (note.time + (note.durationMs ?? 0) - frame.currentMs) * NOTE_SPEED_PX_PER_MS
    const key = keys.find((candidate) => candidate.midi === note.midiNote)
    if (!key || headY < 0 || tailY > ctx.canvas.height) return
    // A note's bottom edge is its time, so it lands on the keys when it is due.
    const top =
      note.durationMs === undefined
        ? headY - NOTE_HEIGHT
        : Math.min(tailY + HOLD_END_GAP_PX, headY - NOTE_HEIGHT)
    ctx.fillStyle = key.isBlack ? PIANO_COLORS.blackNote : PIANO_COLORS.whiteNote
    ctx.beginPath()
    ctx.roundRect(
      key.x + NOTE_INSET_PX,
      top,
      key.width - NOTE_INSET_PX * 2,
      headY - top,
      NOTE_RADIUS / 2
    )
    ctx.fill()
    if (key.width >= LABEL_MIN_KEY_WIDTH_PX)
      drawLabel(
        ctx,
        formatMidiNoteName(note.midiNote, 'piano').replace(/-?\d+$/, ''),
        key.x + key.width / 2,
        headY - NOTE_HEIGHT / 2
      )
  })
}

const findKeyColor = (key: PianoKey, frame: PianoFrame): string => {
  const flash = frame.flashes.find(
    (candidate) => candidate.alpha > 0 && candidate.midi === key.midi
  )
  if (flash) return flash.result === 'miss' ? PIANO_COLORS.miss : PIANO_COLORS.hit
  const isHeld = [...frame.heldKeys].some((held) => findShownKey(frame.range, held) === key.midi)
  if (isHeld) return PIANO_COLORS.heldKey
  return key.isBlack ? PIANO_COLORS.blackKey : PIANO_COLORS.whiteKey
}

const drawKey = (
  ctx: CanvasRenderingContext2D,
  key: PianoKey,
  keyboardTop: number,
  frame: PianoFrame
): void => {
  const keyboardHeight = ctx.canvas.height - keyboardTop
  const height = key.isBlack ? keyboardHeight * PIANO_BLACK_KEY_HEIGHT_RATIO : keyboardHeight
  ctx.fillStyle = findKeyColor(key, frame)
  ctx.strokeStyle = PIANO_COLORS.keyEdge
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(key.x, keyboardTop, key.width, height, [0, 0, 4, 4])
  ctx.fill()
  ctx.stroke()
  if (key.midi % PIANO_NOTE_NAME_COUNT === 0)
    drawLabel(
      ctx,
      formatMidiNoteName(key.midi, 'piano'),
      key.x + key.width / 2,
      ctx.canvas.height - 10
    )
}

/**
 * Where on the canvas the keyboard starts.
 * @param height - The canvas height
 * @returns Distance from the top in pixels
 */
export const getPianoKeyboardTop = (height: number): number =>
  height * (1 - PIANO_KEYBOARD_HEIGHT_RATIO)

/**
 * Draws a piano round: the keyboard along the bottom and each note falling onto its own key.
 * @param canvas - The canvas to draw on
 * @param frame - The song's moment: notes, held keys and recent verdicts
 */
export const drawPianoFrame = (canvas: HTMLCanvasElement, frame: PianoFrame): void => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = ctx.canvas
  const keys = buildPianoKeys(frame.range, width)
  const keyboardTop = getPianoKeyboardTop(height)
  ctx.fillStyle = PIANO_COLORS.background
  ctx.fillRect(0, 0, width, height)
  drawOctaveLines(ctx, keys, keyboardTop)
  drawNotes(ctx, keys, keyboardTop, frame)
  if (frame.combo > 1)
    drawCombo(ctx, frame.combo, keyboardTop)
    // Black keys last: they lie over the white ones.
  ;[...keys]
    .sort((first, second) => Number(first.isBlack) - Number(second.isBlack))
    .forEach((key) => drawKey(ctx, key, keyboardTop, frame))
}
