import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { AVATAR_DEFAULT } from '@/config/avatar'
import AvatarBuilder from './AvatarBuilder.vue'
import AvatarFace from './AvatarFace.vue'

describe('AvatarBuilder', () => {
  it('emits the avatar with only the picked layer changed', async () => {
    const wrapper = mount(AvatarBuilder, { props: { modelValue: { ...AVATAR_DEFAULT } } })
    await wrapper.findAll('button[title="Wink"]')[0].trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([{ ...AVATAR_DEFAULT, eyes: 'wink' }])
  })
})

describe('AvatarFace', () => {
  it('draws the chosen colour and falls back on a bad layer', () => {
    const wrapper = mount(AvatarFace, {
      props: { avatar: { color: '#8ec5e8', eyes: 'nope' as never } }
    })
    expect(wrapper.find('circle').attributes('fill')).toBe('#8ec5e8')
    expect(wrapper.findAll('circle').length).toBeGreaterThan(2)
  })
})
