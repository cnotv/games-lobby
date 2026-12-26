import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { Timer } from 'lucide-vue-next'
import LobbyUIRow from './LobbyUIRow.vue'

describe('LobbyUIRow', () => {
  it('draws the icon before the label', () => {
    const label = mount(LobbyUIRow, { props: { label: 'Round time', icon: Timer } }).find(
      '.lui-row__label'
    )
    expect(label.element.firstElementChild?.tagName.toLowerCase()).toBe('svg')
    expect(label.text()).toBe('Round time')
  })

  it('draws no icon when none is given', () => {
    expect(
      mount(LobbyUIRow, { props: { label: 'Rounds' } })
        .find('svg')
        .exists()
    ).toBe(false)
  })
})
