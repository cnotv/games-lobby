import { describe, it, expect } from 'vitest'
import { findStringInstrument, readLaneCount } from './stringInstrument'

describe('string instrument of a round', () => {
  it.each([
    { instrument: 'piano' as const, stringsPlayed: undefined, strings: null, lanes: 4 },
    { instrument: 'guitar' as const, stringsPlayed: undefined, strings: null, lanes: 4 },
    { instrument: 'bass' as const, stringsPlayed: undefined, strings: null, lanes: 4 },
    { instrument: 'bass' as const, stringsPlayed: 'bass' as const, strings: 'bass', lanes: 4 },
    { instrument: 'piano' as const, stringsPlayed: 'bass' as const, strings: null, lanes: 4 },
    { instrument: 'piano' as const, stringsPlayed: 'guitar' as const, strings: 'guitar', lanes: 6 },
    { instrument: 'bass' as const, stringsPlayed: 'guitar' as const, strings: 'guitar', lanes: 6 }
  ])(
    'lays a $instrument channel out on $lanes lanes with $stringsPlayed in hand',
    ({ instrument, stringsPlayed, strings, lanes }) => {
      const round = { instrument, stringsPlayed }

      expect(findStringInstrument(round)).toBe(strings)
      expect(readLaneCount(round)).toBe(lanes)
    }
  )
})
