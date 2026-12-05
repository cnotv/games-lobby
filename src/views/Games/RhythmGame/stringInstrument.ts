import { INSTRUMENTS, type Instrument } from '@webgamekit/bass-midi'
import { LANES, type RgInstrument } from './config'

type RoundInstrument = { instrument: RgInstrument; stringsPlayed?: Instrument }

/**
 * The strings a round's chart is laid out on, only ever for a player with strings in hand. A
 * guitar gets guitar strings whatever the song's channel is, a bass gets them on a bass channel;
 * keys and piano never do.
 * @param round - The song's instrument and the strings the player plays, if any
 * @returns The strings, or null for four lanes
 */
export const findStringInstrument = ({
  instrument,
  stringsPlayed
}: RoundInstrument): Instrument | null => {
  if (stringsPlayed === 'guitar') return 'guitar'
  return stringsPlayed === 'bass' && instrument === 'bass' ? 'bass' : null
}

/**
 * How many lanes a round has: one per string on a string chart.
 * @param round - The song's instrument and the strings the player plays, if any
 * @returns The lane count
 */
export const readLaneCount = (round: RoundInstrument): number => {
  const stringInstrument = findStringInstrument(round)
  return stringInstrument ? INSTRUMENTS[stringInstrument].openStringMidi.length : LANES
}
