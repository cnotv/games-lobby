import { describe, it, expect } from 'vitest'
import { findStringInstrument, readLaneCount } from './stringInstrument'

describe('string instrument of a round', () => {
  it.each([
    { playInstrument: 'keys' as const, strings: null, lanes: 4 },
    { playInstrument: 'piano' as const, strings: null, lanes: 4 },
    { playInstrument: 'bass' as const, strings: 'bass', lanes: 4 },
    { playInstrument: 'guitar' as const, strings: 'guitar', lanes: 6 }
  ])('lays a round played on $playInstrument on $lanes lanes', (round) => {
    expect(findStringInstrument(round.playInstrument)).toBe(round.strings)
    expect(readLaneCount(round.playInstrument)).toBe(round.lanes)
  })
})
