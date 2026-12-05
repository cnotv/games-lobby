import { ref, shallowRef, onUnmounted, type Ref } from 'vue'
import { createControls, loadMapping } from '@webgamekit/controls'
import { INSTRUMENTS } from '@webgamekit/bass-midi'
import {
  CANVAS_FONT_FAMILY,
  PIANO_NOTE_NAME_COUNT,
  HIT_ZONE_RATIO,
  NOTE_HEIGHT,
  NOTE_RADIUS,
  LANE_COLORS,
  LANE_KEYS,
  CONTROLS_GAME_ID,
  CONTROLS_DEFAULT_MAPPING,
  DIFFICULTY_TEMPO,
  CHART_DIFFICULTY,
  type RgLane,
  type RhythmNote,
  type RgDifficulty,
  type RgSong,
  type RgInstrument
} from './config'
import { fetchSongBacking, fetchSongNotes } from './loadRhythmSong'
import { slowChartNotes, slowLiveSongNotes, slowScheduledNotes } from './tempo'
import { useRoundScore } from './useRoundScore'
import { useHoldNotes } from './useHoldNotes'
import { createRhythmAudio } from './rhythmAudio'
import { useRoundPause } from './useRoundPause'
import { drawPianoFrame } from './drawPianoFrame'
import { drawNoteBar, readNoteBar } from './noteBar'
import { assignPianoKeys, getPianoRange, readKeyTints } from './pianoKeyboard'
import { usePianoKeys } from './usePianoKeys'
import type { KeyTints, LaneFlash, PianoRange, RgPlayInstrument } from './types'
import {
  buildScheduledNotes,
  evaluateHit,
  getComboMultiplier,
  getAccuracy,
  getGrade,
  findHittableNote,
  findFinishedHolds,
  stripHoldNotes,
  findExpiredNotes,
  findWaitingNotes,
  findNotesToHoldFor,
  findWaitingNoteInLane,
  assignStrings
} from './rhythmGameUtilities'
import { findStringInstrument, readLaneCount } from './stringInstrument'
import type { RgScore } from '@/stores/rhythmGame'
import type { ScheduledNote } from '@webgamekit/audio'

type Particle = { x: number; y: number; r: number; alpha: number; color: string; lane: RgLane }

type DrawContext = {
  laneLabels: readonly string[]
  notes: RhythmNote[]
  laneActive: boolean[]
  combo: number
  laneFlashes: LaneFlash[]
}

export type GameDeps = {
  canvas: Ref<HTMLCanvasElement | null>
  song: RgSong
  difficulty: RgDifficulty
  /** Off turns every sustained note into a tap. */
  holdNotes: boolean
  /** Holds a live Strudel song at each note until the player plays it; other songs ignore it. */
  learningMode: boolean
  instrument: RgInstrument
  /** What the player picked, which alone decides the lanes and their names. */
  playInstrument: RgPlayInstrument
  /** Draws a piano keyboard, each note falling onto its own key, instead of the four lanes. */
  isPianoView?: boolean
  /** Leaves the notes and lane keys blank, where there is no keyboard to name. */
  areLettersHidden?: boolean
  startAt: number
  customNotes?: RhythmNote[] | null
  backgroundNotes?: ScheduledNote[] | null
  /** A Strudel song's code, played live with the round; it holds the melody itself. */
  customStrudelCode?: string | null
  /** The live song's track the player charts, named by its sound. */
  customStrudelTrack?: string | null
  /** The lobby muted the charted track. */
  isStrudelTrackMuted?: boolean
  /** The player hears their own bass or guitar, which replaces the song's and the chart's tones. */
  isOwnBassHeard: boolean
  customTempoRate?: number
  onScoreUpdate: (data: RgScore) => void
  onSongEnd: () => void
  /** In Learning mode, the notes due now, for a keyboard that lights its keys. */
  onNotesDue?: (midiNotes: number[]) => void
}

/**
 * The live song's sounds a round leaves unheard: the charted one, when the lobby muted it or the
 * player's own bass takes its place.
 * @param deps - The round's charted track, mute choice and bass
 * @returns The muted sound, if any
 */
export const readMutedSounds = (deps: GameDeps): string[] =>
  (deps.isStrudelTrackMuted || deps.isOwnBassHeard) && deps.customStrudelTrack
    ? [deps.customStrudelTrack]
    : []

const resolveNotes = async (deps: GameDeps): Promise<RhythmNote[]> =>
  deps.song === 'custom' && deps.customNotes?.length
    ? deps.customNotes.map((n) => ({ ...n }))
    : fetchSongNotes(deps.song, CHART_DIFFICULTY)

/**
 * The chart the player sees and the notes the scheduler plays. A live Strudel song still needs its
 * chart scheduled through the chosen instrument: the live mix alone leaves the hits silent.
 * @param chart - The song's chart
 * @param deps - The round's song, instrument and backing
 * @param tempoRate - Share of full speed the round plays at
 * @returns The slowed chart and the notes to schedule
 */
export const buildSongNotes = (
  chart: RhythmNote[],
  deps: GameDeps,
  tempoRate: number
): { chart: RhythmNote[]; scheduled: ScheduledNote[] } => {
  // A player whose bass is heard plays those notes themselves, and a muted channel stays silent.
  // A piano note lands without a sound: the player's keyboard makes it.
  const isChartSilent = deps.isPianoView || deps.isOwnBassHeard || deps.isStrudelTrackMuted
  const gameNotes = isChartSilent ? [] : buildScheduledNotes(chart, deps.instrument)
  const scheduled = deps.backgroundNotes?.length
    ? [...gameNotes, ...deps.backgroundNotes]
    : gameNotes
  return {
    chart: slowChartNotes(deps.holdNotes ? chart : stripHoldNotes(chart), tempoRate),
    // A live Strudel song slows by setcps, which keeps pitch, so its chart notes keep theirs too.
    scheduled: deps.customStrudelCode
      ? slowLiveSongNotes(scheduled, tempoRate)
      : slowScheduledNotes(scheduled, tempoRate)
  }
}

// An uploaded song plays as written; the lobby sets the rate of a song it rendered.
const resolveTempoRate = (deps: GameDeps): number =>
  deps.song === 'custom' ? (deps.customTempoRate ?? 1) : DIFFICULTY_TEMPO[deps.difficulty]

const buildControlsMapping = (
  laneActive: Ref<boolean[]>,
  onPress: (lane: RgLane) => void,
  onRelease: (lane: number) => void
) => ({
  mapping: loadMapping(CONTROLS_GAME_ID) ?? CONTROLS_DEFAULT_MAPPING,
  onAction: (action: string) => {
    if (!action.startsWith('lane-')) return
    const lane = parseInt(action.split('-')[1]) as RgLane
    laneActive.value = laneActive.value.map((_, i) => i === lane) as boolean[] as [
      boolean,
      boolean,
      boolean,
      boolean
    ]
    onPress(lane)
  },
  onRelease: (action: string) => {
    if (!action.startsWith('lane-')) return
    const lane = parseInt(action.split('-')[1])
    laneActive.value = laneActive.value.map((_, i) =>
      i === lane ? false : laneActive.value[i]
    ) as boolean[]
    onRelease(lane)
  }
})

const createControlsMounter =
  (...handlers: Parameters<typeof buildControlsMapping>) =>
  (touchTarget?: HTMLElement | null) =>
    createControls({
      ...buildControlsMapping(...handlers),
      keyboardTarget: null,
      touchTarget: touchTarget ?? null
    })

const spawnParticles = (
  canvas: HTMLCanvasElement,
  particles: Particle[],
  lane: RgLane,
  result: 'perfect' | 'good' | 'miss',
  laneCount: number
): void => {
  const laneW = canvas.width / laneCount
  const cx = laneW * lane + laneW / 2
  const cy = canvas.height * HIT_ZONE_RATIO
  const count = result === 'perfect' ? 8 : result === 'good' ? 5 : 3
  const color = result === 'miss' ? '#ff4040' : LANE_COLORS[lane]
  Array.from({ length: count }, () => {
    particles.push({ x: cx, y: cy, r: 4 + Math.random() * 6, alpha: 1, color, lane })
  })
}

const drawLaneIndicators = (
  ctx: CanvasRenderingContext2D,
  h: number,
  laneW: number,
  laneActive: boolean[],
  laneLabels: readonly string[]
): void => {
  laneLabels.forEach((label, lane) => {
    const cx = laneW * lane + laneW / 2
    const isActive = laneActive[lane]
    const color = LANE_COLORS[lane]
    ctx.strokeStyle = isActive ? color : `${color}60`
    ctx.lineWidth = isActive ? 4 : 1.5
    ctx.fillStyle = isActive ? `${color}70` : 'transparent'
    ctx.shadowBlur = isActive ? 24 : 0
    ctx.shadowColor = color
    ctx.beginPath()
    ctx.arc(cx, h - 40, 22, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.shadowBlur = 0
    ctx.fillStyle = isActive ? '#ffffff' : `${color}aa`
    ctx.font = `bold 13px ${CANVAS_FONT_FAMILY}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, cx, h - 40)
  })
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
}

const drawFrame = (
  canvas: HTMLCanvasElement,
  currentMs: number,
  dt: number,
  context: DrawContext,
  particles: Particle[]
): Particle[] => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return particles
  const { width: w, height: h } = canvas
  const laneCount = context.laneLabels.length
  const laneW = w / laneCount
  const hitZoneY = h * HIT_ZONE_RATIO

  ctx.clearRect(0, 0, w, h)
  ctx.fillStyle = '#07070f'
  ctx.fillRect(0, 0, w, h)
  Array.from({ length: laneCount - 1 }, (_, i) => i + 1).forEach((i) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(laneW * i, 0)
    ctx.lineTo(laneW * i, h)
    ctx.stroke()
  })

  context.laneActive.forEach((active, lane) => {
    if (!active) return
    const grd = ctx.createLinearGradient(laneW * lane, 0, laneW * (lane + 1), 0)
    grd.addColorStop(0, 'transparent')
    grd.addColorStop(0.5, `${LANE_COLORS[lane]}18`)
    grd.addColorStop(1, 'transparent')
    ctx.fillStyle = grd
    ctx.fillRect(laneW * lane, 0, laneW, h)
  })

  const pulse = 0.55 + 0.1 * Math.sin(currentMs / 300)
  ctx.strokeStyle = `rgba(255,255,255,${pulse})`
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, hitZoneY)
  ctx.lineTo(w, hitZoneY)
  ctx.stroke()

  Array.from({ length: laneCount }, (_, lane) => lane).forEach((lane) => {
    ctx.strokeStyle = `${LANE_COLORS[lane]}80`
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(laneW * lane + 4, hitZoneY)
    ctx.lineTo(laneW * (lane + 1) - 4, hitZoneY)
    ctx.stroke()
  })

  context.notes.forEach((note) => {
    if (note.hit !== undefined && !note.holding) return
    const bar = readNoteBar(note, currentMs, hitZoneY)
    if (bar.bottom < 0) return
    drawNoteBar(ctx, bar, {
      x: laneW * note.lane + 6,
      width: laneW - 12,
      color: LANE_COLORS[note.lane],
      isHolding: note.holding,
      label: note.fret === undefined ? '' : String(note.fret)
    })
  })

  context.laneFlashes.forEach((flash, lane) => {
    if (flash.alpha <= 0) return
    const laneColor = LANE_COLORS[lane]
    const effectColor = flash.result === 'perfect' ? '#ffd740' : laneColor
    const flashColor = flash.result === 'miss' ? '#ff4040' : effectColor
    const hex = (v: number): string => Math.round(v).toString(16).padStart(2, '0')
    const cx = laneW * lane + laneW / 2

    ctx.fillStyle = flashColor + hex(flash.alpha * 100)
    ctx.fillRect(laneW * lane, hitZoneY - 40, laneW, 80)

    if (flash.result === 'perfect') {
      const shockRadius = (1 - flash.alpha) * 90
      ctx.strokeStyle = effectColor + hex(flash.alpha * 200)
      ctx.lineWidth = 2.5
      ctx.shadowBlur = 14
      ctx.shadowColor = effectColor
      ctx.beginPath()
      ctx.arc(cx, hitZoneY, shockRadius, 0, Math.PI * 2)
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    if (flash.result !== 'miss') {
      const popScale = 1 + (1 - flash.alpha) * 0.9
      const nw = (laneW - 12) * popScale
      ctx.globalAlpha = flash.alpha
      ctx.shadowBlur = 20
      ctx.shadowColor = effectColor
      ctx.fillStyle = effectColor
      ctx.beginPath()
      ctx.roundRect(
        cx - nw / 2,
        hitZoneY - NOTE_HEIGHT * popScale,
        nw,
        NOTE_HEIGHT * popScale,
        NOTE_RADIUS
      )
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.globalAlpha = 1
    }

    context.laneFlashes[lane].alpha = Math.max(0, flash.alpha - dt * 0.004)
  })

  const alive = particles.filter((p) => p.alpha > 0)
  alive.forEach((p) => {
    ctx.globalAlpha = p.alpha
    ctx.fillStyle = p.color
    ctx.shadowBlur = 8
    ctx.shadowColor = p.color
    ctx.beginPath()
    ctx.arc(p.x + (Math.random() - 0.5) * 20, p.y + (Math.random() - 0.5) * 20, p.r, 0, Math.PI * 2)
    ctx.fill()
    p.alpha -= dt * 0.003
    p.r *= 0.97
  })
  ctx.globalAlpha = 1
  ctx.shadowBlur = 0

  drawLaneIndicators(ctx, h, laneW, context.laneActive, context.laneLabels)

  if (context.combo > 1) {
    const mult = getComboMultiplier(context.combo)
    ctx.fillStyle = '#ffffff'
    ctx.font = `bold 14px ${CANVAS_FONT_FAMILY}`
    ctx.textAlign = 'center'
    ctx.fillText(`${context.combo}× COMBO${mult > 1 ? ` (×${mult})` : ''}`, w / 2, hitZoneY - 20)
    ctx.textAlign = 'left'
  }

  return alive
}

const applyHitFeedback = (
  result: 'perfect' | 'good' | 'miss',
  { lane, midiNote }: RhythmNote,
  laneFlashes: LaneFlash[],
  canvas: HTMLCanvasElement | null,
  particles: Particle[]
): void => {
  if (result !== 'miss') {
    laneFlashes[lane] = { alpha: 1, result, midi: midiNote }
    if (canvas) spawnParticles(canvas, particles, lane, result, laneFlashes.length)
  }
}

type LanePress = {
  notes: RhythmNote[]
  lane: RgLane
  currentMs: number
  playedMidi?: number
  /** The round is stopped, waiting for a note. */
  isHolding: boolean
}

// A held song has stopped for its note, so playing it is right however far the clock ran on.
const findPressedNote = (
  press: LanePress,
  deps: GameDeps
): { index: number; isWaiting: boolean } => {
  const { notes, lane, currentMs, playedMidi, isHolding } = press
  const stringInstrument = findStringInstrument(deps.playInstrument) ?? undefined
  const waitingIndex = isHolding
    ? findWaitingNoteInLane(notes, lane, currentMs, playedMidi, stringInstrument)
    : -1
  return waitingIndex === -1
    ? {
        index: findHittableNote(notes, lane, currentMs, playedMidi, stringInstrument),
        isWaiting: false
      }
    : { index: waitingIndex, isWaiting: true }
}

type RoundMoment = DrawContext & {
  currentMs: number
  dt: number
  particles: Particle[]
  range: PianoRange
}

/**
 * What each lane is called: its key, or its string.
 * @param deps - The round's instrument and letter choice
 * @returns One label per lane, empty when letters are hidden
 */
export const readLaneLabels = (deps: GameDeps): readonly string[] => {
  if (deps.areLettersHidden)
    return Array.from({ length: readLaneCount(deps.playInstrument) }, () => '')
  const stringInstrument = findStringInstrument(deps.playInstrument)
  return stringInstrument ? INSTRUMENTS[stringInstrument].stringNames : LANE_KEYS
}

// Draws one frame in the round's view and returns the particles still alive.
const drawRound = (
  canvas: HTMLCanvasElement,
  deps: GameDeps,
  moment: Omit<RoundMoment, 'laneLabels'>
): Particle[] => {
  const { currentMs, dt, particles, range, ...context } = moment
  if (!deps.isPianoView) {
    const laneLabels = readLaneLabels(deps)
    return drawFrame(canvas, currentMs, dt, { ...context, laneLabels }, particles)
  }
  const { notes, combo, laneFlashes } = context
  drawPianoFrame(canvas, { range, notes, combo, currentMs })
  laneFlashes.forEach((flash) => {
    flash.alpha = Math.max(0, flash.alpha - dt * 0.004)
  })
  return particles
}

/**
 * The chart laid out for the round's view; a string chart's frets are dropped with the letters.
 * @param notes - The song's chart
 * @param deps - The round's view, instrument and letter choice
 * @returns The notes in their lanes
 */
export const arrangeChart = (notes: RhythmNote[], deps: GameDeps): RhythmNote[] => {
  if (deps.isPianoView) return assignPianoKeys(notes)
  const stringInstrument = findStringInstrument(deps.playInstrument)
  if (!stringInstrument) return notes
  const strung = assignStrings(notes, stringInstrument)
  return deps.areLettersHidden ? strung.map(({ fret: _fret, ...note }) => note) : strung
}

const applyMissFeedback = (
  note: RhythmNote,
  laneFlashes: LaneFlash[],
  canvas: HTMLCanvasElement | null,
  particles: Particle[]
): void => {
  note.hit = 'miss'
  laneFlashes[note.lane] = { alpha: 0.6, result: 'miss', midi: note.midiNote }
  if (canvas) spawnParticles(canvas, particles, note.lane, 'miss', laneFlashes.length)
}

const isSongOver = (notes: RhythmNote[], currentMs: number): boolean => {
  const lastNote = notes.at(-1)
  return (
    lastNote !== undefined &&
    currentMs > lastNote.time + 2000 &&
    notes.every((note) => note.hit !== undefined && !note.holding)
  )
}

const clearCanvas = (canvas: HTMLCanvasElement | null): void => {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height)
}

// The verdict on screen; the key replays its animation when the same verdict comes twice.
const useHitDisplay = () => {
  const lastHit = ref<'perfect' | 'good' | 'miss' | null>(null)
  const hitKey = ref(0)
  const showResult = (result: 'perfect' | 'good' | 'miss'): void => {
    lastHit.value = result
    hitKey.value++
  }
  return { lastHit, hitKey, showResult }
}

const createLaneFlashes = (laneCount: number): LaneFlash[] =>
  Array.from({ length: laneCount }, () => ({ alpha: 0, result: 'perfect' as const }))

const readProgress = (currentMs: number, durationMs: number): number =>
  durationMs > 0 ? Math.min(1, Math.max(0, currentMs) / durationMs) : 0

// The drawn keyboard: the keys it spans and the ones lit.
const usePianoDisplay = () => {
  const pianoRange = ref(getPianoRange([]))
  const keyTints = shallowRef<KeyTints>({})
  // Replaced only when a key changes, so the keyboard is not redrawn every frame.
  const showKeyTints = (heldKeys: Set<number>, flashes: LaneFlash[]): void => {
    const tints = readKeyTints(pianoRange.value, heldKeys, flashes)
    if (JSON.stringify(tints) !== JSON.stringify(keyTints.value)) keyTints.value = tints
  }
  return { pianoRange, keyTints, showKeyTints }
}

const reportNotesDue = (deps: GameDeps, notes: RhythmNote[], currentMs: number): void => {
  if (!deps.learningMode) return
  deps.onNotesDue?.(findWaitingNotes(notes, currentMs).map((index) => notes[index].midiNote))
}

/**
 * Manage a rhythm game round: scoring, combo, lane input and the song's progress.
 * @param deps The scene, audio and chart the round plays against
 * @returns Reactive score state and the round's lifecycle controls
 */
export const useRhythmGame = (deps: GameDeps) => {
  const { score, combo, maxCombo, perfect, good, miss, emitScore, registerHit } = useRoundScore(
    deps.onScoreUpdate
  )
  const roundLanes = readLaneCount(deps.playInstrument)
  const laneActive = ref<boolean[]>(Array.from({ length: roundLanes }, () => false))
  const { pianoRange, keyTints, showKeyTints } = usePianoDisplay()

  const tempoRate = resolveTempoRate(deps)
  const audio = createRhythmAudio(tempoRate, deps.customStrudelCode, readMutedSounds(deps))
  const { scheduler, readCurrentMs, startSong, stopSong } = audio
  let scheduledNotes: ScheduledNote[] = []
  const roundPause = useRoundPause(audio, () => scheduledNotes)
  let rafId = 0
  let notes: RhythmNote[] = []
  let particles: Particle[] = []
  const laneCount = deps.isPianoView ? PIANO_NOTE_NAME_COUNT : roundLanes
  // Particles are placed by the lanes; the keyboard lights its keys instead.
  const effectsCanvas = (): HTMLCanvasElement | null =>
    deps.isPianoView ? null : deps.canvas.value
  const laneFlashes = createLaneFlashes(laneCount)
  let lastFrameTime = 0
  let isDestroyed = false
  const { lastHit, hitKey, showResult } = useHitDisplay()
  const progressPct = ref(0)
  const songDurationMs = ref(0)
  const pressLane = (lane: RgLane, playedMidi?: number): void => {
    if (roundPause.isStopped()) return
    const currentMs = readCurrentMs()

    const press = { notes, lane, currentMs, playedMidi, isHolding: roundPause.isWaiting() }
    const { index, isWaiting } = findPressedNote(press, deps)
    if (index === -1) return

    const result = isWaiting ? 'perfect' : evaluateHit(Math.abs(notes[index].time - currentMs))
    notes[index].hit = result
    notes[index].holding = notes[index].durationMs !== undefined && result !== 'miss'
    if (roundPause.isWaiting() && findWaitingNotes(notes, readCurrentMs()).length === 0) {
      roundPause.endWait()
    }

    registerHit(result)
    applyHitFeedback(result, notes[index], laneFlashes, effectsCanvas(), particles)
    showResult(result)
    emitScore()
  }

  const { finishHold, releaseLane: releaseHeldLane } = useHoldNotes({
    getNotes: () => notes,
    readCurrentMs,
    round: { score, combo, registerHit, emitScore },
    laneFlashes,
    showResult
  })

  // A key let go during a pause costs nothing: the hold carries on when the round does.
  const releaseLane = (lane: number): void => {
    if (!roundPause.isStopped()) releaseHeldLane(lane)
  }

  const pianoKeys = usePianoKeys({ onPress: (lane) => pressLane(lane), onRelease: releaseLane })

  const gameLoop = (timestamp: number): void => {
    const dt = timestamp - lastFrameTime
    lastFrameTime = timestamp
    if (roundPause.isStopped()) {
      rafId = requestAnimationFrame(gameLoop)
      return
    }
    const currentMs = readCurrentMs()
    const canvas = deps.canvas.value
    if (!canvas) {
      rafId = requestAnimationFrame(gameLoop)
      return
    }

    findFinishedHolds(notes, currentMs).forEach((i) => finishHold(i, 'complete'))
    // The round stops where it is: stepping the clock back to the note would jerk the others.
    if (deps.learningMode && findNotesToHoldFor(notes, currentMs).length > 0) roundPause.wait()
    // A waiting round never runs a note past its window, so nothing expires while learning.
    const expired = deps.learningMode ? [] : findExpiredNotes(notes, currentMs)
    expired.forEach((i) => {
      registerHit('miss')
      applyMissFeedback(notes[i], laneFlashes, effectsCanvas(), particles)
    })
    if (expired.length > 0) emitScore()

    particles = drawRound(canvas, deps, {
      notes,
      currentMs,
      dt,
      combo: combo.value,
      laneFlashes,
      particles,
      laneActive: laneActive.value,
      range: pianoRange.value
    })
    if (deps.isPianoView) showKeyTints(pianoKeys.heldKeys, laneFlashes)
    reportNotesDue(deps, notes, currentMs)
    progressPct.value = readProgress(currentMs, songDurationMs.value)

    if (isSongOver(notes, currentMs)) {
      scheduler.stop()
      stopSong()
      deps.onSongEnd()
      return
    }

    rafId = requestAnimationFrame(gameLoop)
  }

  const init = async (): Promise<void> => {
    const loadedNotes = await resolveNotes(deps).catch(() => null)
    if (isDestroyed) return
    if (loadedNotes === null) {
      deps.onSongEnd()
      return
    }
    const charted = arrangeChart(loadedNotes, deps)
    pianoRange.value = getPianoRange(loadedNotes.map((note) => note.midiNote))
    const song = buildSongNotes(charted, deps, tempoRate)
    notes = song.chart
    songDurationMs.value = Math.max(
      deps.backgroundNotes?.at(-1)?.time ?? 0,
      notes.at(-1)?.time ?? 0
    )
    scheduledNotes = song.scheduled
    scheduler.start(scheduledNotes, deps.startAt)
    startSong(deps.startAt, () => fetchSongBacking(deps.song).catch(() => null))
    lastFrameTime = performance.now()
    rafId = requestAnimationFrame(gameLoop)
  }

  const destroy = (): void => {
    isDestroyed = true
    stopSong()
    cancelAnimationFrame(rafId)
    scheduler.destroy()
    clearCanvas(deps.canvas.value)
  }

  onUnmounted(destroy)

  return {
    score,
    combo,
    maxCombo,
    perfect,
    good,
    miss,
    laneActive,
    lastHit,
    hitKey,
    init,
    destroy,
    pause: roundPause.pause,
    resume: roundPause.resume,
    pressLane,
    releaseLane,
    pianoRange,
    keyTints,
    pressKey: pianoKeys.pressKey,
    releaseKey: pianoKeys.releaseKey,
    mountControls: createControlsMounter(laneActive, pressLane, releaseLane),
    songDurationMs,
    progressPct,
    getAccuracy: () => getAccuracy(perfect.value, good.value, miss.value),
    getGrade: () => getGrade(getAccuracy(perfect.value, good.value, miss.value))
  }
}
