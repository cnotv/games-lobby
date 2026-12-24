import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { AvatarConfig } from '@/types/avatar'
import { PLAYER_COLORS } from '@/utils/playerProfile'
import AvatarEditor from './AvatarEditor.vue'

const avatar: AvatarConfig = { eyes: 'googly', mouth: 'buck', hair: 'none' }

const press = async (label: string) => {
  const wrapper = mount(AvatarEditor, { props: { avatar, color: PLAYER_COLORS[0] } })
  await wrapper.get(`button[aria-label="${label}"]`).trigger('click')
  return wrapper
}

describe('AvatarEditor', () => {
  it.each([
    ['Next hair', { hair: 'propeller' }],
    ['Previous hair', { hair: 'horns' }],
    ['Next eyes', { eyes: 'cyclops' }],
    ['Previous mouth', { mouth: 'pacifier' }]
  ])('%s changes only that part', async (label, changed) => {
    const wrapper = await press(label)

    expect(wrapper.emitted('update:avatar')).toEqual([[{ ...avatar, ...changed }]])
    expect(wrapper.emitted('update:color')).toBeUndefined()
  })

  it('steps the player colour', async () => {
    const wrapper = await press('Next color')

    expect(wrapper.emitted('update:color')).toEqual([[PLAYER_COLORS[1]]])
    expect(wrapper.emitted('update:avatar')).toBeUndefined()
  })
})
