import { describe, expect, it } from 'vitest'
import { assignBandParts } from './bandParts'

describe('assignBandParts', () => {
  it.each([
    ['hands out free parts in order', ['b', 'a'], {}, { a: 'lead', b: 'bass' }],
    ['keeps a pick', ['a', 'b'], { b: 'lead' }, { a: 'bass', b: 'lead' }],
    [
      'gives a part picked twice to the lowest id',
      ['b', 'a'],
      { a: 'pad', b: 'pad' },
      { a: 'pad', b: 'lead' }
    ],
    ['ignores a pick the song lacks', ['a'], { a: 'organ' }, { a: 'lead' }],
    ['ignores the pick of a player who left', ['a'], { gone: 'lead' }, { a: 'lead' }]
  ])('%s', (_case, playerIds, picks, expected) => {
    expect(assignBandParts(playerIds, picks, ['lead', 'bass', 'pad'])).toEqual(expected)
  })

  it('shares parts once there are more players than parts', () => {
    expect(assignBandParts(['a', 'b', 'c'], {}, ['lead', 'bass'])).toEqual({
      a: 'lead',
      b: 'bass',
      c: 'lead'
    })
  })

  it('assigns nothing for a song without parts', () => {
    expect(assignBandParts(['a'], {}, [])).toEqual({})
  })
})
