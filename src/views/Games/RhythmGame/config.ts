import type { ControlMapping } from '@webgamekit/controls'
import electricPulseBacking from '@/assets/audio/rhythmgame/electric-pulse.mp3'
import electricPulseChart from '@/assets/audio/rhythmgame/electric-pulse.mid?url'
import gridStormBacking from '@/assets/audio/rhythmgame/grid-storm.mp3'
import gridStormChart from '@/assets/audio/rhythmgame/grid-storm.mid?url'
import neonChaseBacking from '@/assets/audio/rhythmgame/neon-chase.mp3'
import neonChaseChart from '@/assets/audio/rhythmgame/neon-chase.mid?url'
import type {
  MapperActionConfig,
  ControlsMapperGameConfig
} from '@/components/ControlsMapper/types'
import type { RgPlayInstrument } from './types'

export const LANES = 4
export const HIT_WINDOW_PERFECT_MS = 50
export const HIT_WINDOW_GOOD_MS = 120
/**
 * How far a note runs past the line before a Learning round stops for it, so a player on time never
 * stops it. Past the good window a press in that gap would count for nothing.
 */
export const LEARNING_WAIT_GRACE_MS = 120
/** Notes of a string chart this close together count as one chord, of which one is charted. */
export const CHORD_WINDOW_MS = 30
export const NOTE_SPEED_PX_PER_MS = 0.35
export const HIT_ZONE_RATIO = 0.82
export const NOTE_HEIGHT = 28
export const NOTE_RADIUS = 8
export const COMBO_THRESHOLDS = [10, 25, 50] as const
export const COMBO_MULTIPLIERS = [2, 4, 8] as const
export const SCORE_PERFECT = 300
export const SCORE_GOOD = 100
export const PIANO_NOTE_NAME_COUNT = 12
export const PIANO_MIN_OCTAVES = 2
/** Shown when a chart has no notes to size the keyboard by: middle C. */
export const PIANO_DEFAULT_LOWEST_MIDI = 60
export const PIANO_BLACK_PITCH_CLASSES: readonly number[] = [1, 3, 6, 8, 10]
/** Shares of a white key's width and of the keyboard's height that a black key takes. */
export const PIANO_BLACK_KEY_WIDTH_RATIO = 0.62
export const PIANO_BLACK_KEY_HEIGHT_RATIO = 0.62
/** Share of the canvas, from the bottom, that the keyboard fills. */
export const PIANO_KEYBOARD_HEIGHT_RATIO = 0.22
/** The app's `--font-sans` stack, spelled out because a canvas cannot read the variable. */
export const CANVAS_FONT_FAMILY = 'inter, system-ui, avenir, helvetica, arial, sans-serif'
export const NOTE_LABEL_COLOR = '#07070f'
/** The 61 keys of a keyboard with key lights, such as the Yamaha EZ-220. */
export const LIGHT_KEYBOARD_RANGE = { lowest: 36, highest: 96 } as const
export const PIANO_COLORS = {
  background: '#07070f',
  whiteKey: '#f4efe6',
  blackKey: '#2b2a3a',
  keyEdge: '#8d89a6',
  heldKey: '#ffc9a9',
  whiteNote: '#a9d6e5',
  blackNote: '#c3b1e1',
  hit: '#ffd740',
  miss: '#ff4040',
  octaveLine: 'rgba(255,255,255,0.1)'
} as const

/** A note this long or longer is held rather than tapped. */
export const HOLD_MIN_MS = 400
/** How far below its true end a hold bar stops, so holds in a row show a gap between them. */
export const HOLD_END_GAP_PX = 30
export const SCORE_HOLD_BONUS = 200
export const MATCHMAKER_ROOM = 'rhythm-game-matchmaker'

/** One per lane; the last two are only used by a guitar's fifth and sixth strings. */
export const LANE_COLORS: readonly string[] = [
  '#00e5ff',
  '#ff4081',
  '#ffd740',
  '#69ff47',
  '#c3b1e1',
  '#ffc9a9'
]
export const LANE_KEYS = ['D', 'F', 'J', 'K'] as const
export const LANE_DIRECTIONS = ['left', 'down', 'up', 'right'] as const

export const CONTROLS_GAME_ID = 'rhythm-game'

export const CONTROLS_ACTIONS: MapperActionConfig[] = LANE_KEYS.map((key, index) => ({
  id: `lane-${index}`,
  label: `Lane ${index + 1} (${key})`,
  directional: true
}))

export const CONTROLS_DEFAULT_MAPPING: ControlMapping = {
  keyboard: Object.fromEntries([
    ...LANE_KEYS.map((key, index) => [key.toLowerCase(), `lane-${index}`]),
    ...LANE_KEYS.map((key, index) => [key.toUpperCase(), `lane-${index}`]),
    ['ArrowLeft', 'lane-0'],
    ['ArrowDown', 'lane-1'],
    ['ArrowUp', 'lane-2'],
    ['ArrowRight', 'lane-3']
  ]),
  'faux-pad': Object.fromEntries(
    LANE_DIRECTIONS.map((direction, index) => [direction, `lane-${index}`])
  ),
  gamepad: {
    'dpad-left': 'lane-0',
    'dpad-down': 'lane-1',
    'dpad-up': 'lane-2',
    'dpad-right': 'lane-3'
  }
}

export const CONTROLS_CONFIG: ControlsMapperGameConfig = {
  gameId: CONTROLS_GAME_ID,
  actions: CONTROLS_ACTIONS,
  defaultMapping: CONTROLS_DEFAULT_MAPPING,
  fauxPad: false
}

export type RgDifficulty = 'very-easy' | 'easy' | 'medium' | 'hard'
export type RgSong = 'electric-pulse' | 'neon-chase' | 'grid-storm' | 'custom'
/** One of the four lanes, or on the piano keyboard one of the twelve note names counted from C. */
export type RgLane = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11
export const GAME_INSTRUMENTS = ['piano', 'bass', 'guitar'] as const
export type RgInstrument = (typeof GAME_INSTRUMENTS)[number]

type InstrumentPreset = {
  waveType: 'sine' | 'square' | 'sawtooth' | 'triangle'
  durationMs: number
  volume: number
  freqMultiplier: number
  attackTimeSec: number
}

/** The Strudel sound the Bass section's synth plays each note on: a real bass, whatever instrument the round uses. */
export const RHYTHM_BASS_SYNTH_SOUND = 'gm_electric_bass_finger'

/** The Strudel sound the Guitar section's synth plays each note on. */
export const RHYTHM_GUITAR_SYNTH_SOUND = 'gm_electric_guitar_clean'

/** The Bass section plays the bass through the synth rather than the raw input, until the player changes it. */
export const RHYTHM_BASS_SYNTH_PERCENT = 100
export const RHYTHM_BASS_MONITOR_PERCENT = 0

/** Monitor's volume once the played channel is muted, leaving it to the player to be heard. */
export const RHYTHM_BASS_MUTED_CHANNEL_MONITOR_PERCENT = 100

/** Where the Strudel editor's Bass tab keeps Monitor's volume; the package does not export the key. */
export const BASS_MONITOR_VOLUME_STORAGE_KEY = 'strudel-editor-bass-monitor-volume'

export const INSTRUMENT_PRESETS: Record<RgInstrument, InstrumentPreset> = {
  piano: {
    waveType: 'triangle',
    durationMs: 90,
    volume: 0.25,
    freqMultiplier: 1,
    attackTimeSec: 0.005
  },
  bass: {
    waveType: 'triangle',
    durationMs: 220,
    volume: 0.3,
    freqMultiplier: 0.5,
    attackTimeSec: 0.003
  },
  guitar: {
    waveType: 'sawtooth',
    durationMs: 110,
    volume: 0.2,
    freqMultiplier: 1,
    attackTimeSec: 0.002
  }
}
export type HitResult = 'perfect' | 'good' | 'miss'

export type RhythmNote = {
  lane: RgLane
  /** Set on a string chart, where the lane is a string: the fret the note is played at. */
  fret?: number
  midiNote: number
  time: number
  /** Set on a sustained note: how long the player keeps the lane down. */
  durationMs?: number
  /** True from the press that starts a hold until it is released or reaches its end. */
  holding?: boolean
  hit?: HitResult
}

export type RgSongDef = {
  id: RgSong
  label: string
  bpm: number
  backingUrl: string
  chartUrl: string
}

/** How far ahead the note scheduler of `@webgamekit/audio` hands notes to the audio clock. */
export const SCHEDULER_LOOKAHEAD_MS = 150

/** Under 1, so the notes the player plays sit on top of the song. */
export const BACKING_VOLUME = 0.7

/** Share of full speed each difficulty plays a song at, so a beginner has time to read the notes. */
export const DIFFICULTY_TEMPO: Record<RgDifficulty, number> = {
  'very-easy': 0.375,
  easy: 0.75,
  medium: 0.85,
  hard: 1
}

/** Difficulty changes only the speed, so every round charts the song's whole track. */
export const CHART_DIFFICULTY: RgDifficulty = 'hard'

/**
 * How long after a held song restarts the clock is carried forward by the wall clock, because
 * Strudel's scheduler reports a stale position until its first tick after starting.
 */
export const RESUME_SETTLE_MS = 200
export const SOUND_PRELOAD_LIMIT_MS = 60000

export const DIFFICULTIES: { id: RgDifficulty; label: string }[] = [
  { id: 'very-easy', label: '37.5%' },
  { id: 'easy', label: '75%' },
  { id: 'medium', label: '85%' },
  { id: 'hard', label: '100%' }
]

export const SONGS: RgSongDef[] = [
  {
    id: 'electric-pulse',
    label: 'Electric Pulse',
    bpm: 120,
    backingUrl: electricPulseBacking,
    chartUrl: electricPulseChart
  },
  {
    id: 'neon-chase',
    label: 'Neon Chase',
    bpm: 128,
    backingUrl: neonChaseBacking,
    chartUrl: neonChaseChart
  },
  {
    id: 'grid-storm',
    label: 'Grid Storm',
    bpm: 140,
    backingUrl: gridStormBacking,
    chartUrl: gridStormChart
  }
]

/** Where the start page keeps what the player picked, so the next visit opens the same. */
/** What a round says when the MIDI piano cannot be heard, by controller status. */
export const MIDI_PIANO_NOTICES: Partial<Record<string, string>> = {
  'no-device': 'No MIDI keyboard found. Plug one in.',
  denied: 'MIDI access was refused. Allow it for this site.',
  unsupported: 'This browser cannot read MIDI. Try Chrome, Edge or Firefox.'
}

export const MULTIPLAYER_MODES = [
  { id: 'vs', label: 'VS' },
  { id: 'band', label: 'Band' }
] as const

export const PLAY_INSTRUMENTS = [
  { id: 'keys', label: 'Keys' },
  { id: 'piano', label: 'Piano' },
  { id: 'bass', label: 'Bass' },
  { id: 'guitar', label: 'Guitar' }
] as const

/** The strings each picked instrument lays the lanes out on; null is the four keyboard lanes. */
export const PLAY_INSTRUMENT_STRINGS: Record<RgPlayInstrument, 'bass' | 'guitar' | null> = {
  keys: null,
  piano: null,
  bass: 'bass',
  guitar: 'guitar'
}

/** The address query key of each start page option a shared link can carry. */
export const SHARE_QUERY_KEYS = {
  song: 'song',
  difficulty: 'speed',
  playInstrument: 'instrument',
  holdNotes: 'hold',
  learningMode: 'learning',
  channel: 'channel',
  isChannelMuted: 'mute'
} as const

export const START_PREFERENCES_STORAGE_KEY = 'rhythm-game-start-preferences'

/** Where songs pasted with the old Songs tab were kept, before the Strudel editor held them. */
export const LEGACY_PASTED_SONGS_STORAGE_KEY = 'rhythm-game-pasted-strudel-songs'

const SHARP_NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
const FLAT_NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const

/**
 * How a played MIDI note becomes a lane and a name on screen, per instrument. The four lanes
 * split the twelve pitch classes into groups of three, counted up from the root pitch class, so
 * a bass starting on its open E string plays E-F# on lane 1, G-A on lane 2, A#-C on lane 3 and C#-D# on lane 4.
 */
export const INSTRUMENT_NOTE_MAP: Record<
  RgInstrument,
  { rootPitchClass: number; noteNames: readonly string[] }
> = {
  piano: { rootPitchClass: 0, noteNames: SHARP_NOTE_NAMES },
  bass: { rootPitchClass: 4, noteNames: FLAT_NOTE_NAMES },
  guitar: { rootPitchClass: 4, noteNames: SHARP_NOTE_NAMES }
}
