import {
  CANVAS_FONT_FAMILY,
  PIANO_COLORS,
  PIANO_KEYBOARD_HEIGHT_RATIO,
  PIANO_NOTE_NAME_COUNT,
  type RhythmNote
} from './config'
import { formatMidiNoteName } from './midiController'
import { drawNoteBar, readNoteBar } from './noteBar'
import { getComboMultiplier } from './rhythmGameUtilities'
import { buildPianoKeys } from './pianoKeyboard'
import type { PianoKey, PianoRange } from './types'

type PianoFrame = {
  range: PianoRange
  notes: RhythmNote[]
  combo: number
  currentMs: number
}

const NOTE_INSET_PX = 1
const LABEL_MIN_KEY_WIDTH_PX = 18

const drawCombo = (ctx: CanvasRenderingContext2D, combo: number, keyboardTop: number): void => {
  const multiplier = getComboMultiplier(combo)
  ctx.fillStyle = PIANO_COLORS.whiteKey
  ctx.font = `bold 14px ${CANVAS_FONT_FAMILY}`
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
    const bar = readNoteBar(note, frame.currentMs, keyboardTop)
    const key = keys.find((candidate) => candidate.midi === note.midiNote)
    if (!key || bar.bottom < 0) return
    drawNoteBar(ctx, bar, {
      x: key.x + NOTE_INSET_PX,
      width: key.width - NOTE_INSET_PX * 2,
      color: key.isBlack ? PIANO_COLORS.blackNote : PIANO_COLORS.whiteNote,
      isHolding: note.holding,
      label:
        key.width >= LABEL_MIN_KEY_WIDTH_PX
          ? formatMidiNoteName(note.midiNote, 'piano').replace(/-?\d+$/, '')
          : ''
    })
  })
}

/**
 * Where on the canvas the keyboard starts.
 * @param height - The canvas height
 * @returns Distance from the top in pixels
 */
export const getPianoKeyboardTop = (height: number): number =>
  height * (1 - PIANO_KEYBOARD_HEIGHT_RATIO)

/**
 * Draws a piano round above the keyboard: each note falling onto its own key.
 * @param canvas - The canvas to draw on
 * @param frame - The song's moment: notes and combo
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
  if (frame.combo > 1) drawCombo(ctx, frame.combo, keyboardTop)
}
