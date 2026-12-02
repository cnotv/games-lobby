import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BassTabButton from './BassTabButton.vue'
import BassTabCheckbox from './BassTabCheckbox.vue'
import BassTabSelect from './BassTabSelect.vue'
import BassTabSlider from './BassTabSlider.vue'
import { GAME_INSTRUMENTS, RHYTHM_BASS_SYNTH_SOUNDS } from '../config'

describe('the Bass tab drawn with LobbyUI', () => {
  it('turns the editor button looks into LobbyUI ones', () => {
    const filled = mount(BassTabButton, { props: { variant: 'default', size: 'sm' } })
    const outline = mount(BassTabButton, { props: { variant: 'outline' } })

    expect(filled.classes()).toEqual(expect.arrayContaining(['lui-btn--primary', 'lui-btn--sm']))
    expect(outline.classes()).toContain('lui-btn--ghost')
  })

  it('passes a click through to the button', async () => {
    let clicks = 0
    const wrapper = mount(BassTabButton, { attrs: { onClick: () => (clicks += 1) } })

    await wrapper.trigger('click')

    expect(clicks).toBe(1)
  })

  it('turns the editor slider list into a number and back', async () => {
    const wrapper = mount(BassTabSlider, {
      props: { modelValue: [85], min: 40, max: 400, step: 5, label: 'Delay' }
    })

    await wrapper.get('input').setValue('120')

    expect((wrapper.get('input').element as HTMLInputElement).max).toBe('400')
    expect(wrapper.emitted('update:modelValue')).toEqual([[[120]]])
  })

  it('reports the chosen input as text', async () => {
    const wrapper = mount(BassTabSelect, {
      props: {
        modelValue: 'default',
        options: [
          { value: 'default', label: 'Default input' },
          { value: 'usb', label: 'USB interface' }
        ]
      }
    })

    await wrapper.get('select').setValue('usb')

    expect(wrapper.emitted('update:modelValue')).toEqual([['usb']])
  })

  it('reports a tick as a boolean', async () => {
    const wrapper = mount(BassTabCheckbox, { props: { modelValue: false } })

    await wrapper.get('input').setValue(true)

    expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
  })
  it.each(GAME_INSTRUMENTS)('plays the bass on the %s picked at the start', (instrument) => {
    expect(RHYTHM_BASS_SYNTH_SOUNDS[instrument]).toMatch(/^gm_/)
  })
})
