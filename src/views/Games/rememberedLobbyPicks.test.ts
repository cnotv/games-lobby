import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import MinigolfLobby from './Minigolf/MinigolfLobby.vue'
import MarbleMadnessLobby from './MarbleMadness/MarbleMadnessLobby.vue'
import { MARBLE_OPTIONS } from './MarbleMadness/config'

const WizardStub = defineComponent({
  render() {
    return h('div', this.$slots['profile-extra']?.())
  }
})

const common = {
  playerName: 'P',
  playerColor: '#fff',
  isHost: true,
  roomId: 'room'
}

describe('options kept outside the setup form', () => {
  beforeEach(() => localStorage.clear())

  it('puts back the Minigolf holes last picked', () => {
    localStorage.setItem('lobby-config:minigolf-matchmaker', '{"holes":"1,3"}')

    const wrapper = mount(MinigolfLobby, {
      global: { stubs: { LobbyUIWizard: WizardStub } },
      props: { ...common, playerList: [], holeCount: 10, selectedHoles: [0, 1, 2] }
    })

    expect(wrapper.emitted('update:selectedHoles')).toEqual([[[1, 3]]])
  })

  it('puts back the Marble Madness mode and marble last picked', () => {
    const marble = MARBLE_OPTIONS[1].id
    localStorage.setItem(
      'lobby-config:marble-madness-matchmaker',
      JSON.stringify({ mode: 'race', marble })
    )

    const wrapper = mount(MarbleMadnessLobby, {
      global: { stubs: { LobbyUIWizard: WizardStub } },
      props: {
        ...common,
        playerList: [],
        playerMarble: MARBLE_OPTIONS[0].id,
        takenMarbles: [],
        mode: 'rush'
      }
    })

    expect(wrapper.emitted('mode-change')).toEqual([['race']])
    expect(wrapper.emitted('marble-change')).toEqual([[marble]])
  })
})
