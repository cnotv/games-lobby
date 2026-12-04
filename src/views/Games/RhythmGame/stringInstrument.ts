import { INSTRUMENTS, type Instrument } from '@webgamekit/bass-midi'
import { LANES, type RgInstrument } from './config'

type RoundInstrument = { instrument: RgInstrument; isGuitarPlayed?: boolean }

/**
 * The strings a round's chart is laid out on. A guitar player gets guitar strings whatever the
 * song's channel is; a guitar channel alone keeps four lanes, so keys can still play it.
 * @param round - The song's instrument and whether a guitar is played
 * @returns The strings, or null for four lanes
 */
export const findStringInstrument = ({
  instrument,
  isGuitarPlayed
}: RoundInstrument): Instrument | null => {
  if (isGuitarPlayed) return 'guitar'
  return instrument === 'bass' ? 'bass' : null
}

/**
 * How many lanes a round has: one per string on a string chart.
 * @param round - The song's instrument and whether a guitar is played
 * @returns The lane count
 */
export const readLaneCount = (round: RoundInstrument): number => {
  const stringInstrument = findStringInstrument(round)
  return stringInstrument ? INSTRUMENTS[stringInstrument].openStringMidi.length : LANES
}
