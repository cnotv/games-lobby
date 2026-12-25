import { describe, expect, it } from 'vitest'
import { mayDraw } from './pictionaryDrawingRights'

const base = { drawerId: 'drawer', guessedPeerIds: new Set(['winner']), guessersDraw: true }

describe('mayDraw', () => {
  it('always lets the drawer draw', () => {
    expect(mayDraw({ ...base, peerId: 'drawer', guessersDraw: false })).toBe(true)
  })

  it('lets a player who already guessed draw when the option is on', () => {
    expect(mayDraw({ ...base, peerId: 'winner' })).toBe(true)
  })

  it('keeps a winner off the canvas when the option is off', () => {
    expect(mayDraw({ ...base, peerId: 'winner', guessersDraw: false })).toBe(false)
  })

  it('keeps a player who has not guessed off the canvas', () => {
    expect(mayDraw({ ...base, peerId: 'other' })).toBe(false)
  })
})
