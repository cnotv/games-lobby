import { describe, expect, it } from 'vitest'
import { buildShareQuery, readShareQuery } from './shareLink'

describe('readShareQuery', () => {
  it('reads every option of a shared link', () => {
    // Arrange
    const query = {
      song: 'neon-chase',
      speed: '100',
      instrument: 'bass',
      hold: '0',
      learning: '1',
      channel: 'Lead',
      mute: '1'
    }

    // Act
    const settings = readShareQuery(query)

    // Assert
    expect(settings).toEqual({
      song: 'neon-chase',
      difficulty: 'hard',
      playInstrument: 'bass',
      holdNotes: false,
      learningMode: true,
      channel: 'Lead',
      isChannelMuted: true
    })
  })

  it.each([
    [{}],
    [{ speed: '42', instrument: 'drums', hold: 'yes', learning: ['1', '0'] }],
    [{ song: '', channel: null, room: 'abc' }]
  ])('leaves out what is missing or invalid in %o', (query) => {
    expect(readShareQuery(query)).toEqual({})
  })
})

describe('buildShareQuery', () => {
  const settings = {
    song: 'strudel:some-song',
    difficulty: 'very-easy',
    playInstrument: 'guitar',
    holdNotes: true,
    learningMode: false,
    isChannelMuted: false
  } as const

  it('adds only what the player picked and keeps the rest of the address', () => {
    // Act
    const query = buildShareQuery({ room: 'abc' }, settings, ['difficulty', 'holdNotes'])

    // Assert
    expect(query).toEqual({ room: 'abc', speed: '37.5', hold: '1' })
  })

  it('drops an option no longer picked or without a value', () => {
    // Act
    const query = buildShareQuery({ channel: 'Lead', mute: '1' }, settings, ['song', 'channel'])

    // Assert
    expect(query).toEqual({ song: 'strudel:some-song' })
  })

  it('reads back what it wrote', () => {
    // Arrange
    const picked = ['song', 'difficulty', 'playInstrument', 'holdNotes', 'learningMode'] as const

    // Act
    const read = readShareQuery(buildShareQuery({}, settings, picked))

    // Assert
    expect(read).toEqual({
      song: 'strudel:some-song',
      difficulty: 'very-easy',
      playInstrument: 'guitar',
      holdNotes: true,
      learningMode: false
    })
  })
})
