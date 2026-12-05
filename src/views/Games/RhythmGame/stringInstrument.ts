import { INSTRUMENTS, type Instrument } from '@webgamekit/bass-midi'
import { LANES, PLAY_INSTRUMENT_STRINGS } from './config'
import type { RgPlayInstrument } from './types'

/**
 * The strings a round's chart is laid out on. Only the picked instrument decides, never the
 * song's channel, so the lanes always match what the player holds.
 * @param playInstrument - The instrument the player picked
 * @returns The strings, or null for four lanes
 */
export const findStringInstrument = (playInstrument: RgPlayInstrument): Instrument | null =>
  PLAY_INSTRUMENT_STRINGS[playInstrument]

/**
 * How many lanes a round has: one per string on a string chart.
 * @param playInstrument - The instrument the player picked
 * @returns The lane count
 */
export const readLaneCount = (playInstrument: RgPlayInstrument): number => {
  const stringInstrument = findStringInstrument(playInstrument)
  return stringInstrument ? INSTRUMENTS[stringInstrument].openStringMidi.length : LANES
}
