import { beforeEach, describe, expect, it } from 'vitest'
import type { LobbyConfigField } from '@/types/lobbyWizard'
import { pickRestorableValues, readSavedConfig, saveConfigValue } from './lobbyConfigMemory'

const fields: LobbyConfigField[] = [
  {
    type: 'select',
    key: 'mode',
    label: 'Mode',
    value: 'a',
    options: [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' }
    ]
  },
  { type: 'checkbox', key: 'hints', label: 'Hints', value: false },
  { type: 'number', key: 'rounds', label: 'Rounds', value: 3, min: 1, max: 5 }
]

describe('lobbyConfigMemory', () => {
  beforeEach(() => localStorage.clear())

  it('keeps earlier options when another is saved', () => {
    saveConfigValue('k', 'mode', 'b')
    saveConfigValue('k', 'hints', true)

    expect(readSavedConfig('k')).toEqual({ mode: 'b', hints: true })
  })

  it('reads nothing from broken storage', () => {
    localStorage.setItem('k', 'not json')

    expect(readSavedConfig('k')).toEqual({})
  })

  it('restores saved values the form offers and does not already show', () => {
    const saved = { mode: 'b', hints: false, rounds: 4 }

    expect(pickRestorableValues(fields, saved)).toEqual([
      ['mode', 'b'],
      ['rounds', 4]
    ])
  })

  it('ignores values no longer offered', () => {
    const saved = { mode: 'gone', rounds: 99, hints: 'yes', unknown: 1 }

    expect(pickRestorableValues(fields, saved as never)).toEqual([])
  })

  it('waits while a select is still loading its options', () => {
    const loading = [{ ...fields[0], isLoading: true }] as LobbyConfigField[]

    expect(pickRestorableValues(loading, { mode: 'b' })).toEqual([])
  })
})
