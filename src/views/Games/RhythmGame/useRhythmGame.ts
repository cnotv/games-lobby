import { ref, shallowRef, computed, onUnmounted, type Ref } from 'vue'
import { createControls, loadMapping } from '@webgamekit/controls'
import { INSTRUMENTS } from '@webgamekit/bass-midi'
import {
  PIANO_NOTE_NAME_COUNT,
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
import { assignPianoKeys, findShownKey, getPianoRange } from './pianoKeyboard'
import { buildStageLanes, drawStage, readTargetTints, spawnParticles } from './stage'
import { usePianoKeys } from './usePianoKeys'
import type {
  LaneFlash,
  Particle,
  PianoRange,
  RgPlayInstrument,
  StageFrame,
  TargetTints
} from './types'
import {
  buildScheduledNotes,
  evaluateHit,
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

const applyHitFeedback = (
  result: 'perfect' | 'good' | 'miss',
  { lane, midiNote }: RhythmNote,
  laneFlashes: LaneFlash[]
): void => {
  if (result !== 'miss') laneFlashes[lane] = { alpha: 1, result, midi: midiNote }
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

/**
 * The lanes of the round's view, across a width.
 * @param deps - The round's view, instrument and letter choice
 * @param range - The keyboard a piano view shows
 * @param width - The width to fill
 * @returns The lanes
 */
const readStageLanes = (deps: GameDeps, range: PianoRange, width: number) =>
  buildStageLanes(
    deps.isPianoView ? [] : readLaneLabels(deps),
    deps.isPianoView ? range : null,
    width
  )

// A piano lane is a key, so its verdicts and presses go to the note's own key.
const aimFlashes = (flashes: LaneFlash[], deps: GameDeps, range: PianoRange): void => {
  flashes.forEach((flash, lane) => {
    flash.target =
      deps.isPianoView && flash.midi !== undefined ? findShownKey(range, flash.midi) : lane
  })
}

const readActiveIds = (
  deps: GameDeps,
  range: PianoRange,
  heldKeys: Set<number>,
  laneActive: boolean[]
): number[] =>
  deps.isPianoView
    ? [...heldKeys].map((held) => findShownKey(range, held))
    : laneActive.flatMap((isActive, lane) => (isActive ? [lane] : []))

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

const applyMissFeedback = (note: RhythmNote, laneFlashes: LaneFlash[]): void => {
  note.hit = 'miss'
  laneFlashes[note.lane] = { alpha: 0.6, result: 'miss', midi: note.midiNote }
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

type RoundMoment = Omit<StageFrame, 'lanes' | 'isPiano' | 'activeIds'> & {
  heldKeys: Set<number>
  laneActive: boolean[]
}

// The targets under the lanes: the keyboard a piano view spans, and the ones lit.
const useStageTargets = (deps: GameDeps) => {
  const pianoRange = ref(getPianoRange([]))
  const targets = computed(() => readStageLanes(deps, pianoRange.value, 100))
  const targetTints = shallowRef<TargetTints>({})
  // Replaced only when a target changes, so they are not redrawn every frame.
  const showTints = (tints: TargetTints): void => {
    if (JSON.stringify(tints) !== JSON.stringify(targetTints.value)) targetTints.value = tints
  }
  // Sparks fly from the lane a note was judged in.
  const burst = (
    canvas: HTMLCanvasElement | null,
    particles: Particle[],
    note: RhythmNote,
    result: 'perfect' | 'good' | 'miss'
  ): void => {
    if (!canvas) return
    const id = deps.isPianoView ? note.midiNote : note.lane
    const lane = readStageLanes(deps, pianoRange.value, canvas.width).find((one) => one.id === id)
    if (lane) spawnParticles(canvas, particles, lane, result)
  }
  // Draws the round's moment, lighting the targets below it.
  const paint = (canvas: HTMLCanvasElement, moment: RoundMoment): Particle[] => {
    const { heldKeys, laneActive, ...frame } = moment
    const range = pianoRange.value
    const activeIds = readActiveIds(deps, range, heldKeys, laneActive)
    aimFlashes(frame.flashes, deps, range)
    showTints(readTargetTints(activeIds, frame.flashes))
    return drawStage(canvas, {
      ...frame,
      activeIds,
      lanes: readStageLanes(deps, range, canvas.width),
      isPiano: deps.isPianoView === true
    })
  }
  return { pianoRange, targets, targetTints, paint, burst }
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
  const { pianoRange, targets, targetTints, paint, burst } = useStageTargets(deps)

  const tempoRate = resolveTempoRate(deps)
  const audio = createRhythmAudio(tempoRate, deps.customStrudelCode, readMutedSounds(deps))
  const { scheduler, readCurrentMs, startSong, stopSong } = audio
  let scheduledNotes: ScheduledNote[] = []
  const roundPause = useRoundPause(audio, () => scheduledNotes)
  let rafId = 0
  let notes: RhythmNote[] = []
  let particles: Particle[] = []
  const laneFlashes = createLaneFlashes(deps.isPianoView ? PIANO_NOTE_NAME_COUNT : roundLanes)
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
    applyHitFeedback(result, notes[index], laneFlashes)
    if (result !== 'miss') burst(deps.canvas.value, particles, notes[index], result)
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
      applyMissFeedback(notes[i], laneFlashes)
      burst(canvas, particles, notes[i], 'miss')
    })
    if (expired.length > 0) emitScore()

    particles = paint(canvas, {
      heldKeys: pianoKeys.heldKeys,
      laneActive: laneActive.value,
      notes,
      flashes: laneFlashes,
      particles,
      combo: combo.value,
      currentMs,
      dt
    })
    progressPct.value = readProgress(currentMs, songDurationMs.value)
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
    targets,
    targetTints,
    pressKey: pianoKeys.pressKey,
    releaseKey: pianoKeys.releaseKey,
    mountControls: createControlsMounter(laneActive, pressLane, releaseLane),
    songDurationMs,
    progressPct,
    getAccuracy: () => getAccuracy(perfect.value, good.value, miss.value),
    getGrade: () => getGrade(getAccuracy(perfect.value, good.value, miss.value))
  }
}
