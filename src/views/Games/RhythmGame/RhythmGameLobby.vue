<script setup lang="ts">
import { computed, defineAsyncComponent, ref, onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { LobbyUIWizard } from '@/components/LobbyUI'
import '@/assets/styles/lobby-ui.scss'
import RhythmGameSummary from './RhythmGameSummary.vue'
import type { RhythmLiveSong } from './types'
import { BASS_TAB_UI } from './bassTabUi/bassTabUi'
import type { LobbyConfigField, LobbyConfigValue, LobbyPlayer } from '@/types/lobbyWizard'
import {
  MATCHMAKER_ROOM,
  CONTROLS_CONFIG,
  CHART_DIFFICULTY,
  DIFFICULTIES,
  DIFFICULTY_TEMPO,
  MULTIPLAYER_MODES,
  PLAY_INSTRUMENTS,
  RHYTHM_BASS_MONITOR_PERCENT,
  RHYTHM_BASS_SYNTH_PERCENT,
  RHYTHM_BASS_SYNTH_SOUND,
  RHYTHM_GUITAR_SYNTH_SOUND,
  SONGS,
  SOUND_PRELOAD_LIMIT_MS
} from './config'
import type { RgPlayInstrument, RgShareOption, SoundLoadProgress } from './types'
import { preloadSongSounds, songFieldLabel } from './strudelPreload'
import { readShareQuery } from './shareLink'
import { useShareLink } from './useShareLink'
import { useRhythmGameStore, type RgPlayer } from '@/stores/rhythmGame'
import { buildLiveSongCode, buildStrudelChart, listStrudelTracks } from './strudelSong'
import { strudelSongNotes } from './strudelNotesCache'
import RhythmGameSongEditorDialog from './RhythmGameSongEditorDialog.vue'
import {
  findGameInstrumentName,
  findStrudelTrackIndex,
  parseStrudelInstrumentFlag
} from './strudelInstruments'
import { readStrudelSavedSongs, STRUDEL_SONGS } from '@webgamekit/strudel-editor/helpers'
import { migrateLegacyPastedSongs } from './legacyPastedSongs'
import type { StrudelExample } from '@webgamekit/strudel-editor/helpers'
import type { MidiTrackInfo, ScheduledNote } from '@webgamekit/audio'
import type { RgDifficulty, RgInstrument, RgSong, RhythmNote } from './config'

const props = defineProps<{
  playerName: string
  playerColor: string
  isHost: boolean
  playerList: LobbyPlayer[]
  rgPlayerList: RgPlayer[]
  roomId: string
  song: RgSong
  difficulty: RgDifficulty
  holdNotes: boolean
  learningMode: boolean
  playInstrument: RgPlayInstrument
  showResults?: boolean
  winnerId?: string | null
  localPeerId?: string
}>()

const emit = defineEmits<{
  'update:playerName': [value: string]
  'update:playerColor': [value: string]
  nameChange: []
  startGame: []
  matchFound: [roomId: string]
  leaveRoom: []
  playAgain: []
  midiParsed: [
    gameNotes: RhythmNote[],
    backgroundNotes: ScheduledNote[],
    songName: string,
    liveSong?: RhythmLiveSong
  ]
  songPicked: [song: RgSong]
  instrumentPicked: [instrument: RgInstrument]
  'update:difficulty': [difficulty: RgDifficulty]
  'update:holdNotes': [holdNotes: boolean]
  'update:learningMode': [learningMode: boolean]
  'update:playInstrument': [playInstrument: RgPlayInstrument]
}>()

const store = useRhythmGameStore()
const linked = readShareQuery(useRoute().query)
const selectedTrackIndex = ref(0)
/** Leaves the picked channel of a Strudel song unheard in the round. */
const isChannelMuted = ref(linked.isChannelMuted ?? false)
/** The channel a shared link asks for, until its song has opened. */
let linkedChannel = linked.channel
// The Bass tab is the editor's own, with its tuner, fretboard and calibration; it loads with the tab.
const StrudelBassTab = defineAsyncComponent(() =>
  import('@webgamekit/strudel-editor').then((editor) => editor.StrudelBassTab)
)

const STRUDEL_SONG_PREFIX = 'strudel:'
// The songs saved in the Strudel editor come first, then the songs it ships with.
migrateLegacyPastedSongs()
const savedSongs = ref<StrudelExample[]>(readStrudelSavedSongs())
const strudelSongs = computed(() => [...savedSongs.value, ...STRUDEL_SONGS])
const editorOpen = ref(false)
const selectedStrudelId = ref<string | null>(null)
const strudelSong = ref<{
  code: string
  cyclesPerSecond: number
  midi: ArrayBuffer
  tracks: MidiTrackInfo[]
} | null>(null)
// The song is not playable until it is rendered, so the round cannot start before. Only the
// song picked last counts: an earlier pick still rendering is ignored when it finishes.
const renderingStrudelId = ref<string | null>(null)
const soundProgress = ref<SoundLoadProgress | null>(null)

const lobbyClosed = { value: false }
const ACTIVATION_EVENTS = ['pointerdown', 'keydown'] as const

// Writing each Strudel song's notes ahead makes a pick instant, and stops when the lobby closes so
// it never competes with a round's song for the engine. It waits for the player's first click or
// key: the engine cannot start audio before one, and would wait for it with every pick queued
// behind.
const writeSongsAhead = (): void => {
  ACTIVATION_EVENTS.forEach((name) => window.removeEventListener(name, writeSongsAhead))
  void strudelSongNotes.prefetch(strudelSongs.value, () => lobbyClosed.value)
}

// The lobby is rebuilt when a round ends or is left, so the song picked before is picked again.
const restorePickedSong = async (): Promise<void> => {
  const pickedValue = store.customSongValue
  if (pickedValue === null) return
  const isStillThere = songField.value.options?.some((option) => option.value === pickedValue)
  if (isStillThere) await pickSong(pickedValue)
  else fallBackToDefaultSong()
}

onMounted(() => {
  void restorePickedSong()
  if (navigator.userActivation?.hasBeenActive) writeSongsAhead()
  else ACTIVATION_EVENTS.forEach((name) => window.addEventListener(name, writeSongsAhead))
})
onUnmounted(() => {
  lobbyClosed.value = true
  ACTIVATION_EVENTS.forEach((name) => window.removeEventListener(name, writeSongsAhead))
})

const availableTracks = computed(() => strudelSong.value?.tracks ?? [])

const songField = computed(
  (): LobbyConfigField => ({
    type: 'select',
    key: 'song',
    label: songFieldLabel(renderingStrudelId.value !== null, soundProgress.value),
    isLoading: renderingStrudelId.value !== null,
    value:
      selectedStrudelId.value === null
        ? props.song
        : `${STRUDEL_SONG_PREFIX}${selectedStrudelId.value}`,
    options: [
      ...SONGS.map((song) => ({ value: song.id, label: `${song.label} (${song.bpm} BPM)` })),
      ...strudelSongs.value.map((song) => ({
        value: `${STRUDEL_SONG_PREFIX}${song.id}`,
        label: song.label
      }))
    ]
  })
)

const difficultyField = computed(
  (): LobbyConfigField => ({
    type: 'select',
    key: 'difficulty',
    label: 'Speed',
    value: props.difficulty,
    options: DIFFICULTIES.map(({ id, label }) => ({ value: id, label }))
  })
)

const holdNotesField = computed(
  (): LobbyConfigField => ({
    type: 'checkbox',
    key: 'holdNotes',
    label: 'Hold notes',
    value: props.holdNotes
  })
)

const playInstrumentField = computed(
  (): LobbyConfigField => ({
    type: 'select',
    key: 'playInstrument',
    label: 'Instrument',
    value: props.playInstrument,
    options: PLAY_INSTRUMENTS.map(({ id, label }) => ({ value: id, label }))
  })
)

const stringDeviceLabel = computed(
  () =>
    PLAY_INSTRUMENTS.find(
      ({ id }) => id === props.playInstrument && (id === 'bass' || id === 'guitar')
    )?.label
)

const learningModeField = computed(
  (): LobbyConfigField => ({
    type: 'checkbox',
    key: 'learningMode',
    label: 'Learning mode',
    value: props.learningMode
  })
)

const isMultiplayer = computed(() => props.playerList.length > 1)
// The song, its speed and the mode are the host's to set; a guest only reads them.
const isGuest = computed(() => isMultiplayer.value && !props.isHost)

const readOnlyField = (key: string, label: string, text: string): LobbyConfigField => ({
  type: 'select',
  key,
  label,
  value: text,
  asText: true,
  options: [{ value: text, label: text }]
})

const modeField = computed(
  (): LobbyConfigField => ({
    type: 'select',
    key: 'mode',
    label: 'Mode',
    value: store.multiplayerMode,
    options: MULTIPLAYER_MODES.map(({ id, label }) => ({ value: id, label }))
  })
)

const trackField = computed(
  (): LobbyConfigField => ({
    type: 'select',
    key: 'track',
    label: 'Channel',
    value: selectedTrackIndex.value,
    // Channel names carry a note count, too long to sit side by side over a bar.
    asText: true,
    options: availableTracks.value.map((track) => ({
      value: track.index,
      label: `${track.name} (${track.noteCount}n)`
    }))
  })
)

const muteChannelField = computed(
  (): LobbyConfigField => ({
    type: 'checkbox',
    key: 'muteChannel',
    label: 'Mute played channel',
    value: isChannelMuted.value
  })
)

const hostFields = computed((): LobbyConfigField[] => [
  ...(isMultiplayer.value ? [modeField.value] : []),
  songField.value,
  difficultyField.value,
  holdNotesField.value,
  playInstrumentField.value,
  // Only a live Strudel song can be held, and only for a player alone with it.
  ...(selectedStrudelId.value === null || isMultiplayer.value ? [] : [learningModeField.value]),
  // In a band each player is handed a channel instead.
  ...(availableTracks.value.length > 1 && !store.isBand ? [trackField.value] : []),
  // Only a live Strudel song can leave a channel out.
  ...(selectedStrudelId.value === null ? [] : [muteChannelField.value])
])

const hostSongLabel = computed(
  () => store.customSongName || (SONGS.find((song) => song.id === props.song)?.label ?? '')
)

const guestFields = computed((): LobbyConfigField[] => [
  readOnlyField(
    'mode',
    'Mode',
    MULTIPLAYER_MODES.find(({ id }) => id === store.multiplayerMode)?.label ?? ''
  ),
  readOnlyField('song', 'Song', hostSongLabel.value),
  readOnlyField(
    'difficulty',
    'Speed',
    DIFFICULTIES.find(({ id }) => id === props.difficulty)?.label ?? ''
  ),
  holdNotesField.value,
  playInstrumentField.value
])

const configFields = computed(() => (isGuest.value ? guestFields.value : hostFields.value))

const { markPicked, forgetPicked } = useShareLink(() => ({
  // A guest's song is the host's, and may be one only the host has.
  song: isGuest.value ? undefined : String(songField.value.value),
  difficulty: props.difficulty,
  playInstrument: props.playInstrument,
  holdNotes: props.holdNotes,
  learningMode: props.learningMode,
  channel: availableTracks.value.find((track) => track.index === selectedTrackIndex.value)?.name,
  isChannelMuted: isChannelMuted.value
}))

const emitStrudelSong = (difficulty: RgDifficulty): void => {
  const song = strudelSongs.value.find((candidate) => candidate.id === selectedStrudelId.value)
  // A guest's own song, picked before joining, must not replace the host's.
  if (song === undefined || strudelSong.value === null || isGuest.value) return
  const { code, cyclesPerSecond, midi, tracks } = strudelSong.value
  const tempoRate = DIFFICULTY_TEMPO[difficulty]
  emit(
    'midiParsed',
    buildStrudelChart(midi, selectedTrackIndex.value, CHART_DIFFICULTY),
    [],
    song.label,
    {
      strudelCode: buildLiveSongCode(code, cyclesPerSecond, tempoRate),
      tempoRate,
      track: tracks.find((track) => track.index === selectedTrackIndex.value)?.name ?? null,
      isTrackMuted: isChannelMuted.value,
      bandParts: tracks.map((track) => ({
        name: track.name,
        notes: buildStrudelChart(midi, track.index, CHART_DIFFICULTY)
      }))
    }
  )
}

const findPlayedTrack = <Track extends { name: string }>(
  tracks: Track[],
  playInstrument: RgPlayInstrument
): Track | undefined =>
  tracks.find((track) => findGameInstrumentName(track.name) === playInstrument)

// With an instrument picked, a new song opens on its channel, not on the song's own favourite.
const chooseOpeningTrack = (
  tracks: MidiTrackInfo[],
  instrumentFlag: string | null,
  playInstrument: RgPlayInstrument,
  channel: string | undefined
): { trackIndex: number; instrument: RgInstrument | null } => {
  const playedTrack =
    tracks.find((track) => track.name === channel) ?? findPlayedTrack(tracks, playInstrument)
  return playedTrack === undefined
    ? {
        trackIndex: findStrudelTrackIndex(tracks, instrumentFlag) ?? tracks[0].index,
        instrument: findGameInstrumentName(instrumentFlag)
      }
    : { trackIndex: playedTrack.index, instrument: findGameInstrumentName(playedTrack.name) }
}

// A note whose sound is still downloading is dropped, so the round waits for them here.
const loadSongSounds = (songCode: string, isStillPicked: () => boolean): Promise<void> =>
  preloadSongSounds(async () => {
    const { preloadStrudelSong } = await import('@webgamekit/strudel-editor/helpers')
    await preloadStrudelSong(songCode, (loaded, total) => {
      if (isStillPicked()) soundProgress.value = { loaded, total }
    })
  }, SOUND_PRELOAD_LIMIT_MS)

const pickStrudelSong = async (strudelId: string): Promise<void> => {
  const song = strudelSongs.value.find((candidate) => candidate.id === strudelId)
  if (song === undefined) return
  selectedStrudelId.value = strudelId
  store.customSongValue = `${STRUDEL_SONG_PREFIX}${strudelId}`
  strudelSong.value = null
  renderingStrudelId.value = strudelId
  soundProgress.value = null
  const isStillPicked = (): boolean => selectedStrudelId.value === strudelId
  try {
    const { midi, cyclesPerSecond } = await strudelSongNotes.notesFor(song.id, song.code)
    if (!isStillPicked()) return
    const tracks = listStrudelTracks(midi)
    if (tracks.length === 0) throw new Error('This song has no pitched notes to play')
    const instrumentFlag = parseStrudelInstrumentFlag(song.code)
    strudelSong.value = { code: song.code, cyclesPerSecond, midi, tracks }
    const { trackIndex, instrument: gameInstrument } = chooseOpeningTrack(
      tracks,
      instrumentFlag,
      props.playInstrument,
      linkedChannel
    )
    selectedTrackIndex.value = trackIndex
    // A link that names the instrument keeps it, whatever the channel it opens on.
    const keepsInstrument = linkedChannel !== undefined && linked.playInstrument !== undefined
    linkedChannel = undefined
    if (gameInstrument !== null) announceInstrument(gameInstrument, keepsInstrument)
    emitStrudelSong(props.difficulty)
    await loadSongSounds(song.code, isStillPicked)
  } catch {
    if (!isStillPicked()) return
    fallBackToDefaultSong()
  } finally {
    if (renderingStrudelId.value === strudelId) renderingStrudelId.value = null
  }
}

const pickSong = async (songValue: string): Promise<void> => {
  if (songValue.startsWith(STRUDEL_SONG_PREFIX)) {
    await pickStrudelSong(songValue.slice(STRUDEL_SONG_PREFIX.length))
    return
  }
  selectedStrudelId.value = null
  renderingStrudelId.value = null
  strudelSong.value = null
  const builtInSong = SONGS.find((song) => song.id === songValue)
  if (builtInSong === undefined) return
  store.customSongValue = null
  emit('songPicked', builtInSong.id)
}

const pickDifficulty = (difficultyValue: string): void => {
  const pickedDifficulty = DIFFICULTIES.find((difficulty) => difficulty.id === difficultyValue)
  if (pickedDifficulty === undefined) return
  emit('update:difficulty', pickedDifficulty.id)
  if (selectedStrudelId.value !== null) emitStrudelSong(pickedDifficulty.id)
}

// A bass channel means the player has a bass in hand, unless they already said what they play.
const announceInstrument = (instrument: RgInstrument, keepsInstrument = false): void => {
  emit('instrumentPicked', instrument)
  if (!keepsInstrument && instrument === 'bass' && props.playInstrument === 'keys') {
    emit('update:playInstrument', 'bass')
  }
}

const pickPlayedChannel = (playInstrument: RgPlayInstrument): void => {
  const playedTrack = findPlayedTrack(strudelSong.value?.tracks ?? [], playInstrument)
  if (playedTrack !== undefined && playedTrack.index !== selectedTrackIndex.value) {
    pickTrack(playedTrack.index)
  }
}

const pickPlayInstrument = (instrumentValue: string): void => {
  const picked = PLAY_INSTRUMENTS.find((playInstrument) => playInstrument.id === instrumentValue)
  if (picked === undefined) return
  emit('update:playInstrument', picked.id)
  if (selectedStrudelId.value !== null) pickPlayedChannel(picked.id)
}

const pickTrack = (trackIndex: number): void => {
  if (selectedStrudelId.value === null) return
  selectedTrackIndex.value = trackIndex
  const pickedTrackName = strudelSong.value?.tracks.find(
    (track) => track.index === trackIndex
  )?.name
  const trackInstrument = findGameInstrumentName(pickedTrackName ?? null)
  if (trackInstrument !== null) announceInstrument(trackInstrument)
  emitStrudelSong(props.difficulty)
}

const toggleChannelMute = (isMuted: boolean): void => {
  isChannelMuted.value = isMuted
  emitStrudelSong(props.difficulty)
}

const pickMode = (modeValue: string): void => {
  const picked = MULTIPLAYER_MODES.find((mode) => mode.id === modeValue)
  if (picked !== undefined) store.multiplayerMode = picked.id
}

const SHARE_OPTIONS: Partial<Record<string, RgShareOption>> = {
  song: 'song',
  difficulty: 'difficulty',
  holdNotes: 'holdNotes',
  learningMode: 'learningMode',
  playInstrument: 'playInstrument',
  track: 'channel',
  muteChannel: 'isChannelMuted'
}

const shareChoice = (key: string): void => {
  const option = SHARE_OPTIONS[key]
  if (option !== undefined) markPicked(option)
  // Another song has its own channels.
  if (option !== 'song') return
  linkedChannel = undefined
  forgetPicked('channel')
}

const handleConfig = async (key: string, value: LobbyConfigValue): Promise<void> => {
  shareChoice(key)
  if (key === 'mode') pickMode(String(value))
  if (key === 'song') await pickSong(String(value))
  if (key === 'difficulty') pickDifficulty(String(value))
  if (key === 'holdNotes') emit('update:holdNotes', value === true)
  if (key === 'learningMode') emit('update:learningMode', value === true)
  if (key === 'playInstrument') pickPlayInstrument(String(value))
  if (key === 'track') pickTrack(Number(value))
  if (key === 'muteChannel') toggleChannelMute(value === true)
}

const fallBackToDefaultSong = (): void => {
  selectedStrudelId.value = null
  renderingStrudelId.value = null
  strudelSong.value = null
  store.customSongValue = null
  selectedTrackIndex.value = 0
  emit('songPicked', SONGS[0].id)
}

// The editor can save, change or delete songs, so the list is read again when it closes, and a
// picked song whose code changed is written again rather than played from the old notes.
const refreshSavedSongs = (): void => {
  const previousSongs = savedSongs.value
  savedSongs.value = readStrudelSavedSongs()
  const changedSongIds = previousSongs
    .filter(
      (previousSong) =>
        savedSongs.value.find((song) => song.id === previousSong.id)?.code !== previousSong.code
    )
    .map((song) => song.id)
  changedSongIds.forEach((songId) => strudelSongNotes.forgetSong(songId))
  // A saved or edited song is written now, while the player is in the lobby, so a round never
  // waits on it.
  savedSongs.value
    .filter((song) => previousSongs.find((previous) => previous.id === song.id)?.code !== song.code)
    .forEach((song) => void strudelSongNotes.notesFor(song.id, song.code).catch(() => undefined))
  const pickedId = selectedStrudelId.value
  if (pickedId === null || !changedSongIds.includes(pickedId)) return
  if (strudelSongs.value.some((song) => song.id === pickedId)) {
    void pickSong(`${STRUDEL_SONG_PREFIX}${pickedId}`)
  } else {
    fallBackToDefaultSong()
  }
}

const closeEditor = (): void => {
  editorOpen.value = false
  refreshSavedSongs()
}
</script>

<template>
  <RhythmGameSongEditorDialog v-if="editorOpen" @close="closeEditor" />

  <LobbyUIWizard
    :player-name="playerName"
    :player-color="playerColor"
    :is-host="isHost"
    :player-list="playerList"
    :room-id="roomId"
    :matchmaker-room="MATCHMAKER_ROOM"
    :config-fields="configFields"
    :controls="CONTROLS_CONFIG"
    :string-device-label="stringDeviceLabel"
    :action-tab-label="isHost ? 'Songs' : undefined"
    :show-results="showResults"
    :can-start="renderingStrudelId === null"
    @update:player-name="emit('update:playerName', $event)"
    @update:player-color="emit('update:playerColor', $event)"
    @name-change="emit('nameChange')"
    @config-change="handleConfig"
    @start-game="emit('startGame')"
    @match-found="emit('matchFound', $event)"
    @leave-room="emit('leaveRoom')"
    @play-again="emit('playAgain')"
    @action-tab="editorOpen = true"
    @instrument-picked="emit('instrumentPicked', $event)"
  >
    <template #bass>
      <div class="rgl-bass" data-theme="dark">
        <StrudelBassTab
          :ui="BASS_TAB_UI"
          :instrument="playInstrument === 'guitar' ? 'guitar' : 'bass'"
          :instrument-picker="false"
          :synth-sound="
            playInstrument === 'guitar' ? RHYTHM_GUITAR_SYNTH_SOUND : RHYTHM_BASS_SYNTH_SOUND
          "
          :sound-picker="false"
          :default-synth-percent="RHYTHM_BASS_SYNTH_PERCENT"
          :default-monitor-percent="RHYTHM_BASS_MONITOR_PERCENT"
          auto-start
        />
      </div>
    </template>

    <template #summary>
      <RhythmGameSummary
        :player-list="rgPlayerList"
        :winner-id="winnerId ?? null"
        :local-peer-id="localPeerId ?? ''"
        :is-host="isHost"
        :team-score="store.isBand ? store.teamScore : undefined"
        results-only
      />
    </template>
  </LobbyUIWizard>
</template>

<style scoped>
/* The Bass tab's own text takes the LobbyUI look through the fonts and colours it reads. */
.rgl-bass {
  --strudel-bass-note-font: var(--lui-font);
  --strudel-bass-label-font: var(--lui-font);
  --color-foreground: var(--lui-text-color);
  --color-muted-foreground: var(--lui-text-color);

  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
}
</style>
