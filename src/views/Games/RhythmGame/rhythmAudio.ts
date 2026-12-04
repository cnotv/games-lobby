import { createNoteScheduler, type NoteScheduler, type ScheduledNote } from '@webgamekit/audio'
import { BACKING_VOLUME, RESUME_SETTLE_MS, SCHEDULER_LOOKAHEAD_MS } from './config'
import { startSlowedBacking } from './slowedBacking'
import { songMsFromPosition } from './strudelSong'
import type { StrudelLiveSong } from '@webgamekit/strudel-editor/helpers'

// The notes inside the lookahead were already handed to the audio clock before the pause.
const readNotesAhead = (notes: ScheduledNote[], atMs: number): ScheduledNote[] =>
  notes.filter(({ time }) => time > atMs + SCHEDULER_LOOKAHEAD_MS)

/**
 * The sound of a round: the note scheduler, and either a shipped song's recording played at the
 * round's tempo or a Strudel song played live. A live song is also the round's clock, so the
 * falling notes follow what is heard rather than drifting from it.
 * @param tempoRate - Share of full speed, 1 for the recording as it is
 * @param strudelCode - Code of a Strudel song to play live, its tempo already set; none for others
 * @param mutedSounds - Sounds of the live song to leave unheard, such as the bass the player plays
 * @returns The scheduler, the round's clock, and functions to start and stop the song
 */
export const createRhythmAudio = (
  tempoRate: number,
  strudelCode: string | null | undefined,
  mutedSounds: string[] = []
): {
  scheduler: NoteScheduler
  readCurrentMs: () => number
  startSong: (startAt: number, loadBacking: () => Promise<ArrayBuffer | null>) => void
  stopSong: () => void
  /** Holds a live song and its clock where they are; a recording cannot be held. */
  pauseSong: (heldAtMs?: number) => void
  resumeSong: () => Promise<void>
  isHeld: () => boolean
  /** Stops the whole round, sound and clock, until it is resumed. */
  pauseRound: () => void
  /** Carries the round on from where it was paused, playing the notes still ahead. */
  resumeRound: (notes: ScheduledNote[]) => Promise<void>
  isPaused: () => boolean
} => {
  const audio: {
    context: AudioContext | null
    backing: AudioBufferSourceNode | null
    liveSong: StrudelLiveSong | null
    liveTimer: ReturnType<typeof setTimeout> | null
    stopped: boolean
    heldAtMs: number | null
    resumedFrom: { ms: number; at: number } | null
    paused: { atMs: number; wasHeld: boolean } | null
    loadBacking: (() => Promise<ArrayBuffer | null>) | null
    /** Counts pauses, so a recording still decoding when one lands is dropped. */
    pauseCount: number
  } = {
    context: null,
    backing: null,
    liveSong: null,
    liveTimer: null,
    stopped: false,
    heldAtMs: null,
    resumedFrom: null,
    paused: null,
    loadBacking: null,
    pauseCount: 0
  }
  const scheduler = createNoteScheduler(() => {
    audio.context = new AudioContext()
    return audio.context
  })

  const startBacking = async (audioData: ArrayBuffer): Promise<void> => {
    if (tempoRate === 1 || audio.context === null) {
      await scheduler.startBacking(audioData, BACKING_VOLUME).catch(() => undefined)
      return
    }
    const pauseCount = audio.pauseCount
    const backing = await startSlowedBacking(
      audio.context,
      audioData,
      BACKING_VOLUME,
      () => scheduler.currentMs,
      tempoRate
    ).catch(() => null)
    if (pauseCount !== audio.pauseCount) backing?.stop()
    else audio.backing = backing
  }

  const playBacking = (): void => {
    const pauseCount = audio.pauseCount
    void audio.loadBacking?.().then((backing) => {
      const isCurrent = pauseCount === audio.pauseCount && !audio.paused && !audio.stopped
      if (backing !== null && isCurrent) void startBacking(backing)
    })
  }

  const playLiveSong = async (code: string): Promise<void> => {
    const { playStrudelSong } = await import('@webgamekit/strudel-editor/helpers')
    const liveSong = await playStrudelSong(code, { mutedSounds }).catch(() => null)
    if (audio.stopped) {
      await liveSong?.stop()
      return
    }
    audio.liveSong = liveSong
    // A song still loading when the round was paused starts out held.
    if (audio.paused) pauseSong(audio.paused.atMs)
  }

  const readSongMs = (): number => {
    const position = audio.liveSong?.readPosition()
    return position === undefined ? scheduler.currentMs : songMsFromPosition(position)
  }

  const readCurrentMs = (): number => {
    if (audio.paused !== null) return audio.paused.atMs
    if (audio.heldAtMs !== null) return audio.heldAtMs
    const sinceResume =
      audio.resumedFrom === null ? Infinity : performance.now() - audio.resumedFrom.at
    return audio.resumedFrom !== null && sinceResume < RESUME_SETTLE_MS
      ? audio.resumedFrom.ms + sinceResume
      : readSongMs()
  }

  const pauseSong = (heldAtMs?: number): void => {
    if (audio.liveSong === null || audio.heldAtMs !== null) return
    audio.heldAtMs = heldAtMs ?? readCurrentMs()
    audio.liveSong.pause()
  }

  const resumeSong = async (): Promise<void> => {
    if (audio.heldAtMs === null) return
    const heldAtMs = audio.heldAtMs
    await audio.liveSong?.resume()
    audio.resumedFrom = { ms: heldAtMs, at: performance.now() }
    audio.heldAtMs = null
  }

  const pauseRound = (): void => {
    if (audio.paused !== null) return
    const atMs = readCurrentMs()
    const wasHeld = audio.heldAtMs !== null
    pauseSong(atMs)
    audio.paused = { atMs, wasHeld }
    audio.pauseCount += 1
    scheduler.stop()
    audio.backing?.stop()
    audio.backing = null
  }

  const resumeRound = async (notes: ScheduledNote[]): Promise<void> => {
    if (audio.paused === null) return
    const { atMs, wasHeld } = audio.paused
    audio.paused = null
    // A song held for a note in a learning round stays held for it.
    if (!wasHeld) await resumeSong()
    scheduler.start(readNotesAhead(notes, atMs), Date.now() - atMs)
    if (!strudelCode) playBacking()
  }

  return {
    scheduler,
    readCurrentMs,
    pauseSong,
    resumeSong,
    pauseRound,
    resumeRound,
    isPaused: () => audio.paused !== null,
    isHeld: () => audio.heldAtMs !== null,
    // A missing recording or song is only a quieter round, so the notes play on without it.
    startSong: (startAt, loadBacking) => {
      if (strudelCode) {
        audio.liveTimer = setTimeout(
          () => void playLiveSong(strudelCode),
          Math.max(0, startAt - Date.now())
        )
        return
      }
      audio.loadBacking = loadBacking
      playBacking()
    },
    stopSong: () => {
      audio.stopped = true
      if (audio.liveTimer !== null) clearTimeout(audio.liveTimer)
      audio.backing?.stop()
      void audio.liveSong?.stop()
      audio.liveSong = null
    }
  }
}
