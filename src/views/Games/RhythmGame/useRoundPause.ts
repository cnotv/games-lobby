import type { ScheduledNote } from '@webgamekit/audio'
import type { createRhythmAudio } from './rhythmAudio'

type PausableAudio = Pick<ReturnType<typeof createRhythmAudio>, 'pauseRound' | 'resumeRound'>

/**
 * Why a round stands still: the player paused it, or it waits for a note to be played. Both hold
 * the whole round the same way, and it carries on only when neither is left.
 * @param audio - The round's sound and clock
 * @param readNotes - The notes the scheduler plays
 * @returns Functions to set and lift each reason
 */
export const useRoundPause = (audio: PausableAudio, readNotes: () => ScheduledNote[]) => {
  const reasons = { isPaused: false, isWaiting: false }
  const carryOn = async (): Promise<void> => {
    if (!reasons.isPaused && !reasons.isWaiting) await audio.resumeRound(readNotes())
  }
  return {
    pause: (): void => {
      reasons.isPaused = true
      audio.pauseRound()
    },
    resume: (): Promise<void> => {
      reasons.isPaused = false
      return carryOn()
    },
    waitAt: (noteMs: number): void => {
      reasons.isWaiting = true
      audio.pauseRound(noteMs)
    },
    endWait: (): void => {
      reasons.isWaiting = false
      void carryOn()
    },
    /**
     * Whether a player paused the round.
     * @returns True when nothing moves and nothing can be played
     */
    isStopped: (): boolean => reasons.isPaused,
    isWaiting: (): boolean => reasons.isWaiting
  }
}
