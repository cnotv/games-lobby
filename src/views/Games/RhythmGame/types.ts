import type { RgDifficulty, RgLane } from './config'

/** The last note an instrument played, as the game shows it over its lane. */
export type PlayedNote = { label: string; lane: RgLane; key: number; midi: number }

export type SongNotes = { midi: ArrayBuffer; cyclesPerSecond: number }

export type SongNotesStorage = {
  read: (songCode: string) => SongNotes | null
  write: (songCode: string, notes: SongNotes) => void
}

export type RgStartPreferences = {
  difficulty: RgDifficulty
  holdNotes: boolean
  learningMode: boolean
  useBass: boolean
  useMidiPiano: boolean
}
