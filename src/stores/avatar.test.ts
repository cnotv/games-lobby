import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { AVATAR_DEFAULT, AVATAR_STORAGE_KEY } from '@/config/avatar'
import type { AvatarConfig } from '@/types/avatar'
import { useAvatarStore } from './avatar'

const freshStore = () => {
  setActivePinia(createPinia())
  return useAvatarStore()
}

describe('avatar store', () => {
  beforeEach(() => localStorage.clear())

  it('keeps the first random avatar for the next visit', () => {
    const first = { ...freshStore().avatar }

    expect(freshStore().avatar).toEqual(first)
  })

  it('remembers a change', () => {
    const picked: AvatarConfig = { eyes: 'dizzy', mouth: 'duck', hair: 'egg' }
    freshStore().setAvatar(picked)

    expect(freshStore().avatar).toEqual(picked)
  })

  it('survives stored values it does not know', () => {
    localStorage.setItem(AVATAR_STORAGE_KEY, '{"eyes":"laser"}')
    expect(freshStore().avatar).toEqual(AVATAR_DEFAULT)

    localStorage.setItem(AVATAR_STORAGE_KEY, 'not json')
    expect(freshStore().avatar.eyes).toBeTruthy()
  })
})
