import type { RgDifficulty, RgLane, RhythmNote } from './config'

/** What the player plays the lanes with, besides the keys and touch that always work. */
export type RgPlayInstrument = 'keys' | 'piano' | 'bass' | 'guitar'

/** The last note an instrument played, as the game shows it over its lane. */
export type PlayedNote = { label: string; lane: RgLane; key: number; midi: number }

export type PianoRange = { lowest: number; highest: number }

/** A falling note's edges, in pixels from the top of the canvas. */
export type NoteBar = { top: number; bottom: number }

export type NoteBarStyle = {
  x: number
  width: number
  color: string
  label: string
  isHolding?: boolean
}

/** Why a target under a lane is lit. */
export type TargetTint = 'held' | 'hit' | 'miss'

export type TargetTints = Partial<Record<number, TargetTint>>

/** A lane notes fall down: a string, a key letter, or a piano key, which is named by its note. */
export type StageLane = {
  id: number
  x: number
  width: number
  color: string
  label: string
  /** Lies over its neighbours, as a black key does. */
  isOverlay: boolean
}

export type Particle = { x: number; y: number; r: number; alpha: number; color: string }

export type StageFrame = {
  lanes: StageLane[]
  isPiano: boolean
  notes: RhythmNote[]
  /** The lanes held down. */
  activeIds: number[]
  flashes: LaneFlash[]
  particles: Particle[]
  combo: number
  currentMs: number
  dt: number
}

export type PianoKey = { midi: number; isBlack: boolean; x: number; width: number }

export type LaneFlash = {
  alpha: number
  result: 'perfect' | 'good' | 'miss'
  /** The note the verdict is for, which the piano keyboard flashes at its own key. */
  midi?: number
  /** The id of the lane it shows on, set as the frame is drawn. */
  target?: number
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

/** The start page options a shared link carries, each only when set. */
export type RgShareSettings = Partial<
  RgStartPreferences & {
    /** The Song option's value: a built-in song's id, or a Strudel song's behind `strudel:`. */
    song: string
    /** The name of the picked channel of a Strudel song. */
    channel: string
    isChannelMuted: boolean
  }
>

export type RgShareOption = keyof RgShareSettings

/** VS: everyone charts the host's channel. Band: each player charts their own. */
export type RgMultiplayerMode = 'vs' | 'band'

/** One channel of a song with its chart, as a band hands it to a player. */
export type RgBandPart = { name: string; notes: RhythmNote[] }

/** A Strudel song a round plays live, and the track of it the player charts. */
export type RhythmLiveSong = {
  strudelCode: string
  tempoRate: number
  track: string | null
  /** The lobby muted the charted track. */
  isTrackMuted: boolean
  bandParts: RgBandPart[]
}
