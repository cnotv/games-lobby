import type { RgDifficulty, RgLane } from './config'

/** What the player plays the lanes with, besides the keys and touch that always work. */
export type RgPlayInstrument = 'keys' | 'piano' | 'bass'

/** The last note an instrument played, as the game shows it over its lane. */
export type PlayedNote = { label: string; lane: RgLane; key: number; midi: number }

export type PianoRange = { lowest: number; highest: number }

export type PianoKey = { midi: number; isBlack: boolean; x: number; width: number }

export type LaneFlash = {
  alpha: number
  result: 'perfect' | 'good' | 'miss'
  /** The note the verdict is for, which the piano keyboard flashes at its own key. */
  midi?: number
}

export type SongNotes = { midi: ArrayBuffer; cyclesPerSecond: number }

export type SoundLoadProgress = { loaded: number; total: number }

export type SongNotesStorage = {
  read: (songCode: string) => SongNotes | null
  write: (songCode: string, notes: SongNotes) => void
}

export type RgStartPreferences = {
  difficulty: RgDifficulty
  holdNotes: boolean
  learningMode: boolean
  playInstrument: RgPlayInstrument
}

/** A Strudel song a round plays live, and the track of it the player charts. */
export type RhythmLiveSong = {
  strudelCode: string
  tempoRate: number
  track: string | null
  /** The lobby muted the charted track. */
  isTrackMuted: boolean
}
