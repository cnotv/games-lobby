import { describe, it, expect } from 'vitest'
import { findStringInstrument, readLaneCount } from './stringInstrument'

describe('string instrument of a round', () => {
  it.each([
    { instrument: 'piano' as const, isGuitarPlayed: false, strings: null, lanes: 4 },
    { instrument: 'guitar' as const, isGuitarPlayed: false, strings: null, lanes: 4 },
    { instrument: 'bass' as const, isGuitarPlayed: false, strings: 'bass', lanes: 4 },
    { instrument: 'piano' as const, isGuitarPlayed: true, strings: 'guitar', lanes: 6 },
    { instrument: 'bass' as const, isGuitarPlayed: true, strings: 'guitar', lanes: 6 }
  ])(
    'lays a $instrument channel out on $lanes lanes with guitar $isGuitarPlayed',
    ({ instrument, isGuitarPlayed, strings, lanes }) => {
      const round = { instrument, isGuitarPlayed }

      expect(findStringInstrument(round)).toBe(strings)
      expect(readLaneCount(round)).toBe(lanes)
    }
  )
})
