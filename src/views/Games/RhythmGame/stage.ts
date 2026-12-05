import {
  CANVAS_FONT_FAMILY,
  HIT_ZONE_RATIO,
  LANE_COLORS,
  NOTE_HEIGHT,
  NOTE_RADIUS,
  PIANO_LANE_COLORS,
  PIANO_NOTE_NAME_COUNT,
  type RhythmNote
} from './config'
import { formatMidiNoteName } from './midiController'
import { drawNoteBar, readNoteBar } from './noteBar'
import { buildPianoKeys } from './pianoKeyboard'
import { getComboMultiplier } from './rhythmGameUtilities'
import type { LaneFlash, Particle, PianoRange, StageFrame, StageLane, TargetTints } from './types'

const LANE_INSET_PX = 6
const LANE_INSET_RATIO = 0.04
const LABEL_MIN_LANE_WIDTH_PX = 18

/**
 * The lanes notes fall down: one per string or key letter, or one per piano key. This is all that
 * tells the views apart; they are drawn alike.
 * @param labels - One label per lane of a lane view
 * @param range - The keyboard's range, for a piano view; null for a lane view
 * @param width - The width to fill
 * @returns The lanes, those lying over others last
 */
export const buildStageLanes = (
  labels: readonly string[],
  range: PianoRange | null,
  width: number
): StageLane[] => {
  if (range === null)
    return labels.map((label, lane) => ({
      id: lane,
      x: (width / labels.length) * lane,
      width: width / labels.length,
      color: LANE_COLORS[lane],
      label,
      isOverlay: false
    }))
  return buildPianoKeys(range, width)
    .map(({ midi, x, width: keyWidth, isBlack }) => ({
      id: midi,
      x,
      width: keyWidth,
      color: isBlack ? PIANO_LANE_COLORS.black : PIANO_LANE_COLORS.white,
      label: midi % PIANO_NOTE_NAME_COUNT === 0 ? formatMidiNoteName(midi, 'piano') : '',
      isOverlay: isBlack
    }))
    .sort((first, second) => Number(first.isOverlay) - Number(second.isOverlay))
}

/**
 * Which targets light up: those held down, and those a note was just judged on, which wins.
 * @param activeIds - The lanes held down
 * @param flashes - The recent verdicts, each on its lane
 * @returns A tint for each lit lane
 */
export const readTargetTints = (activeIds: number[], flashes: LaneFlash[]): TargetTints =>
  Object.fromEntries([
    ...activeIds.map((id) => [id, 'held'] as const),
    ...flashes
      .filter((flash) => flash.alpha > 0 && flash.target !== undefined)
      .map((flash) => [flash.target, flash.result === 'miss' ? 'miss' : 'hit'] as const)
  ])

/**
 * Throws sparks from where a lane meets the line.
 * @param canvas - The canvas the round is drawn on
 * @param particles - The sparks in flight, added to
 * @param lane - The lane that was judged
 * @param result - The verdict, which sets how many fly and their colour
 */
export const spawnParticles = (
  canvas: HTMLCanvasElement,
  particles: Particle[],
  lane: StageLane,
  result: LaneFlash['result']
): void => {
  const x = lane.x + lane.width / 2
  const y = canvas.height * HIT_ZONE_RATIO
  const count = result === 'perfect' ? 8 : result === 'good' ? 5 : 3
  const color = result === 'miss' ? '#ff4040' : lane.color
  Array.from({ length: count }, () => {
    particles.push({ x, y, r: 4 + Math.random() * 6, alpha: 1, color })
  })
}

const readInset = (width: number): number => Math.min(LANE_INSET_PX, width * LANE_INSET_RATIO)

const drawBackground = (ctx: CanvasRenderingContext2D, lanes: StageLane[]): void => {
  const { width, height } = ctx.canvas
  ctx.fillStyle = '#07070f'
  ctx.fillRect(0, 0, width, height)
  lanes
    .filter((lane) => !lane.isOverlay && lane.x > 0)
    .forEach((lane) => {
      ctx.fillStyle = 'rgba(255,255,255,0.06)'
      ctx.fillRect(lane.x, 0, 1, height)
    })
}

const drawActiveLanes = (ctx: CanvasRenderingContext2D, frame: StageFrame): void => {
  frame.lanes
    .filter((lane) => frame.activeIds.includes(lane.id))
    .forEach(({ x, width, color }) => {
      const gradient = ctx.createLinearGradient(x, 0, x + width, 0)
      gradient.addColorStop(0, 'transparent')
      gradient.addColorStop(0.5, `${color}18`)
      gradient.addColorStop(1, 'transparent')
      ctx.fillStyle = gradient
      ctx.fillRect(x, 0, width, ctx.canvas.height)
    })
}

const drawHitLine = (ctx: CanvasRenderingContext2D, frame: StageFrame, lineY: number): void => {
  const pulse = 0.55 + 0.1 * Math.sin(frame.currentMs / 300)
  ctx.strokeStyle = `rgba(255,255,255,${pulse})`
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, lineY)
  ctx.lineTo(ctx.canvas.width, lineY)
  ctx.stroke()
  frame.lanes
    .filter((lane) => !lane.isOverlay)
    .forEach(({ x, width, color }) => {
      ctx.strokeStyle = `${color}80`
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x + readInset(width), lineY)
      ctx.lineTo(x + width - readInset(width), lineY)
      ctx.stroke()
    })
}

const readNoteLabel = (note: RhythmNote, isPiano: boolean): string => {
  if (isPiano) return formatMidiNoteName(note.midiNote, 'piano').replace(/-?\d+$/, '')
  return note.fret === undefined ? '' : String(note.fret)
}

const drawNotes = (ctx: CanvasRenderingContext2D, frame: StageFrame, lineY: number): void => {
  frame.notes.forEach((note) => {
    if (note.hit !== undefined && !note.holding) return
    const bar = readNoteBar(note, frame.currentMs, lineY)
    const lane = frame.lanes.find(({ id }) => id === (frame.isPiano ? note.midiNote : note.lane))
    if (!lane || bar.bottom < 0) return
    drawNoteBar(ctx, bar, {
      x: lane.x + readInset(lane.width),
      width: lane.width - readInset(lane.width) * 2,
      color: lane.color,
      label: lane.width >= LABEL_MIN_LANE_WIDTH_PX ? readNoteLabel(note, frame.isPiano) : '',
      isHolding: note.holding
    })
  })
}

const drawFlash = (
  ctx: CanvasRenderingContext2D,
  lane: StageLane,
  { alpha, result }: LaneFlash,
  lineY: number
): void => {
  const effectColor = result === 'perfect' ? '#ffd740' : lane.color
  const flashColor = result === 'miss' ? '#ff4040' : effectColor
  const hex = (value: number): string => Math.round(value).toString(16).padStart(2, '0')
  const center = lane.x + lane.width / 2

  ctx.fillStyle = flashColor + hex(alpha * 100)
  ctx.fillRect(lane.x, lineY - 40, lane.width, 80)

  if (result === 'perfect') {
    ctx.strokeStyle = effectColor + hex(alpha * 200)
    ctx.lineWidth = 2.5
    ctx.shadowBlur = 14
    ctx.shadowColor = effectColor
    ctx.beginPath()
    ctx.arc(center, lineY, (1 - alpha) * 90, 0, Math.PI * 2)
    ctx.stroke()
    ctx.shadowBlur = 0
  }

  if (result === 'miss') return
  const popScale = 1 + (1 - alpha) * 0.9
  const popWidth = (lane.width - readInset(lane.width) * 2) * popScale
  ctx.globalAlpha = alpha
  ctx.shadowBlur = 20
  ctx.shadowColor = effectColor
  ctx.fillStyle = effectColor
  ctx.beginPath()
  ctx.roundRect(
    center - popWidth / 2,
    lineY - NOTE_HEIGHT * popScale,
    popWidth,
    NOTE_HEIGHT * popScale,
    NOTE_RADIUS
  )
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.globalAlpha = 1
}

const drawParticles = (
  ctx: CanvasRenderingContext2D,
  particles: Particle[],
  dt: number
): Particle[] => {
  const alive = particles.filter((particle) => particle.alpha > 0)
  alive.forEach((particle) => {
    ctx.globalAlpha = particle.alpha
    ctx.fillStyle = particle.color
    ctx.shadowBlur = 8
    ctx.shadowColor = particle.color
    ctx.beginPath()
    ctx.arc(
      particle.x + (Math.random() - 0.5) * 20,
      particle.y + (Math.random() - 0.5) * 20,
      particle.r,
      0,
      Math.PI * 2
    )
    ctx.fill()
    particle.alpha -= dt * 0.003
    particle.r *= 0.97
  })
  ctx.globalAlpha = 1
  ctx.shadowBlur = 0
  return alive
}

const drawCombo = (ctx: CanvasRenderingContext2D, combo: number, lineY: number): void => {
  const multiplier = getComboMultiplier(combo)
  ctx.fillStyle = '#ffffff'
  ctx.font = `bold 14px ${CANVAS_FONT_FAMILY}`
  ctx.textAlign = 'center'
  ctx.fillText(
    `${combo}× COMBO${multiplier > 1 ? ` (×${multiplier})` : ''}`,
    ctx.canvas.width / 2,
    lineY - 20
  )
  ctx.textAlign = 'left'
}

/**
 * Draws one moment of a round above its targets, alike for lanes and piano keys, and fades the
 * verdicts and sparks.
 * @param canvas - The canvas to draw on
 * @param frame - The lanes, the notes and what was just played
 * @returns The sparks still in flight
 */
export const drawStage = (canvas: HTMLCanvasElement, frame: StageFrame): Particle[] => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return frame.particles
  const lineY = canvas.height * HIT_ZONE_RATIO
  drawBackground(ctx, frame.lanes)
  drawActiveLanes(ctx, frame)
  drawHitLine(ctx, frame, lineY)
  drawNotes(ctx, frame, lineY)
  frame.flashes.forEach((flash) => {
    const lane = frame.lanes.find(({ id }) => id === flash.target)
    if (!lane || flash.alpha <= 0) return
    drawFlash(ctx, lane, flash, lineY)
    flash.alpha = Math.max(0, flash.alpha - frame.dt * 0.004)
  })
  const alive = drawParticles(ctx, frame.particles, frame.dt)
  if (frame.combo > 1) drawCombo(ctx, frame.combo, lineY)
  return alive
}
