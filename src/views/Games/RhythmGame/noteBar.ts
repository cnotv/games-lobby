import {
  CANVAS_FONT_FAMILY,
  HOLD_END_GAP_PX,
  NOTE_HEIGHT,
  NOTE_LABEL_COLOR,
  NOTE_RADIUS,
  NOTE_SPEED_PX_PER_MS,
  type RhythmNote
} from './config'
import type { NoteBar, NoteBarStyle } from './types'

/**
 * Where a falling note is drawn, in every view. Its bottom edge is its time, so it lands on the
 * line when it is due and never passes it, however long it waits there.
 * @param note - The note
 * @param currentMs - The song's moment
 * @param lineY - Where notes land, in pixels from the top
 * @returns The bar's top and bottom edges
 */
export const readNoteBar = (note: RhythmNote, currentMs: number, lineY: number): NoteBar => {
  const readY = (timeMs: number): number => lineY - (timeMs - currentMs) * NOTE_SPEED_PX_PER_MS
  const bottom = Math.min(readY(note.time), lineY)
  const shortestTop = bottom - NOTE_HEIGHT
  if (note.durationMs === undefined) return { top: shortestTop, bottom }
  return {
    top: Math.min(readY(note.time + note.durationMs) + HOLD_END_GAP_PX, shortestTop),
    bottom
  }
}

const GLOW_BLUR_PX = 12
const HOLDING_GLOW_BLUR_PX = 24

/**
 * Draws a note's glowing bar with its label at the end that lands first.
 * @param ctx - The canvas to draw on
 * @param bar - The bar's top and bottom edges
 * @param style - Its place across the canvas, colour, label and whether it is being held; an empty
 * label draws none
 */
export const drawNoteBar = (
  ctx: CanvasRenderingContext2D,
  { top, bottom }: NoteBar,
  { x, width, color, label, isHolding }: NoteBarStyle
): void => {
  ctx.shadowBlur = isHolding ? HOLDING_GLOW_BLUR_PX : GLOW_BLUR_PX
  ctx.shadowColor = color
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, top, width, bottom - top, NOTE_RADIUS / 2)
  ctx.fill()
  ctx.shadowBlur = 0
  if (!label) return
  ctx.fillStyle = NOTE_LABEL_COLOR
  ctx.font = `bold 16px ${CANVAS_FONT_FAMILY}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, x + width / 2, bottom - NOTE_HEIGHT / 2)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
}
