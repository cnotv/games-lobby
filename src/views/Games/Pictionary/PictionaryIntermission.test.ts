import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import PictionaryIntermission from './PictionaryIntermission.vue'

const players = [
  { id: 'a', name: 'Swift Koala', color: '#f2a9b7', score: 262 },
  { id: 'b', name: 'Bold Cat', color: '#a9d6f2', score: 140 }
]

const mountIntermission = (playerList = players) =>
  mount(PictionaryIntermission, {
    props: { roundNumber: 2, totalRounds: 5, intermissionLeft: 3, word: 'Honeycomb', playerList }
  })

describe('PictionaryIntermission', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('recaps every score in the order given', () => {
    const wrapper = mountIntermission()
    const names = wrapper.findAll('.pictionary-intermission__name').map((name) => name.text())
    const points = wrapper.findAll('.pictionary-intermission__points').map((score) => score.text())
    expect(names).toEqual(['Swift Koala', 'Bold Cat'])
    expect(points).toEqual(['262', '140'])
  })

  it('shows an avatar for each player and no skip icon', () => {
    const wrapper = mountIntermission()
    expect(wrapper.findAll('.pictionary-intermission__avatar')).toHaveLength(2)
    expect(wrapper.find('.lui-inline-icon').exists()).toBe(false)
  })

  it('highlights the word that was to be guessed', () => {
    expect(mountIntermission().get('.pictionary-intermission__answer').text()).toBe('Honeycomb')
  })

  it('shows no recap when nobody has joined', () => {
    expect(mountIntermission([]).find('.pictionary-intermission__scores').exists()).toBe(false)
  })
})
