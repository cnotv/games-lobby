import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { slideRangeInput } from '@/composables/useMenuNavigation'
import LobbyUIOptionSlider from './LobbyUIOptionSlider.vue'

const optionsOf = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ value: `v${index}`, label: `Label ${index}` }))

const mountSlider = (count: number, picked = 'v1') =>
  mount(LobbyUIOptionSlider, {
    props: { modelValue: picked, options: optionsOf(count), label: 'Level' }
  })

describe('LobbyUIOptionSlider', () => {
  it.each([
    [2, 2, 0],
    [3, 3, 0],
    [4, 4, 0],
    [5, 0, 2],
    [10, 0, 2],
    [11, 0, 3]
  ])('with %i options draws %i steps and %i arrows', (count, steps, arrows) => {
    const wrapper = mountSlider(count)

    expect(wrapper.findAll('.lui-option-slider__step')).toHaveLength(steps)
    expect(wrapper.findAll('button')).toHaveLength(arrows)
    expect(wrapper.findAll('.lui-option-slider__label')).toHaveLength(steps)
    expect(
      wrapper.get(steps ? '.lui-option-slider__label--picked' : '.lui-option-slider__value').text()
    ).toBe('Label 1')
    expect(wrapper.get('input').attributes('aria-valuetext')).toBe('Label 1')
  })

  it('sizes itself to the longest label and the number of steps', () => {
    const wrapper = mountSlider(3)

    const style = wrapper.get('.lui-option-slider').attributes('style')
    expect(style).toContain('--lui-option-chars: 7')
    expect(style).toContain('--lui-option-count: 3')
  })

  it('draws the labels after the track, so they sit below it', () => {
    const face = mountSlider(3).get('.lui-option-slider__face').element
    const [track, labels] = [
      face.querySelector('.lui-option-slider__rail'),
      face.querySelector('.lui-option-slider__labels')
    ]
    expect(track?.compareDocumentPosition(labels as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('reports the option the slider moves to', async () => {
    const wrapper = mountSlider(3)

    await wrapper.get('input').setValue('2')

    expect(wrapper.emitted('update:modelValue')).toEqual([['v2']])
  })

  it.each([
    [0, 'v0'],
    [1, 'v2']
  ])('moves one option with arrow %i', async (arrow, expected) => {
    const wrapper = mountSlider(6)

    await wrapper.findAll('button')[arrow].trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[expected]])
  })

  it('disables the arrow that would leave the list', () => {
    const wrapper = mountSlider(6, 'v0')

    const [previous, next] = wrapper.findAll('button')

    expect(previous.attributes('disabled')).toBeDefined()
    expect(next.attributes('disabled')).toBeUndefined()
  })

  it('shows few options as sliding text when told to', () => {
    const wrapper = mount(LobbyUIOptionSlider, {
      props: { modelValue: 'v0', options: optionsOf(2), label: 'Input', asText: true }
    })

    expect(wrapper.findAll('.lui-option-slider__step')).toHaveLength(0)
    expect(wrapper.get('.lui-option-slider__value').text()).toBe('Label 0')
  })

  it.each([
    [10, undefined, false],
    [11, undefined, true],
    [3, true, true],
    [20, false, false]
  ])('with %i options and showAll %s offers the list: %s', (count, showAll, offered) => {
    const wrapper = mount(LobbyUIOptionSlider, {
      props: { modelValue: 'v0', options: optionsOf(count), label: 'Level', showAll }
    })

    expect(wrapper.find('[aria-label="Show all Level"]').exists()).toBe(offered)
  })

  it('picks an option from the list and closes it', async () => {
    const wrapper = mount(LobbyUIOptionSlider, {
      props: { modelValue: 'v0', options: optionsOf(12), label: 'Level' },
      global: { stubs: { teleport: true } }
    })
    await wrapper.get('[aria-label="Show all Level"]').trigger('click')
    const choices = wrapper.findAll('.lui-option-dialog__option')

    expect(choices).toHaveLength(12)
    await choices[7].trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['v7']])
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it.each(['activate', 'decrease'] as const)(
    'opens the list on the %s menu action of its slider',
    async (action) => {
      const wrapper = mount(LobbyUIOptionSlider, {
        props: { modelValue: 'v0', options: optionsOf(12), label: 'Level' },
        global: { stubs: { teleport: true } }
      })

      slideRangeInput(wrapper.get('input').element, action)
      await nextTick()

      expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    }
  )
})
