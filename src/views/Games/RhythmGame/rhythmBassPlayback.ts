import { readBassPlayback, type StrudelBassPlayback } from '@webgamekit/strudel-editor/helpers'
import {
  BASS_MONITOR_VOLUME_STORAGE_KEY,
  RHYTHM_BASS_MONITOR_PERCENT,
  RHYTHM_BASS_MUTED_CHANNEL_MONITOR_PERCENT,
  RHYTHM_BASS_SYNTH_PERCENT
} from './config'

/**
 * What the player's own bass sounds like in a round, as set in the lobby's Bass section.
 * @param useBass - Whether the round is played with a bass
 * @returns The monitor gain and synth level, both 0 without a bass
 */
export const readRhythmBassPlayback = (useBass: boolean): StrudelBassPlayback =>
  useBass
    ? readBassPlayback({
        monitorPercent: RHYTHM_BASS_MONITOR_PERCENT,
        synthPercent: RHYTHM_BASS_SYNTH_PERCENT
      })
    : { monitorVolume: 0, synthVolume: 0 }

/**
 * Whether the player hears their own bass, which then replaces the song's.
 * @param playback - The round's bass playback
 * @returns True when the raw bass or the synth can be heard
 */
export const isBassHeard = ({ monitorVolume, synthVolume }: StrudelBassPlayback): boolean =>
  monitorVolume > 0 || synthVolume > 0

/** Sets Monitor for a muted channel; a Bass tab already on screen reads it when mounted again. */
export const raiseBassMonitor = (): void => {
  localStorage.setItem(
    BASS_MONITOR_VOLUME_STORAGE_KEY,
    String(RHYTHM_BASS_MUTED_CHANNEL_MONITOR_PERCENT)
  )
}
