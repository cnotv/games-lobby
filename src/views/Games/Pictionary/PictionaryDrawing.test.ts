import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import PictionaryDrawing from './PictionaryDrawing.vue'
import { CanvasEditor } from '@/components/CanvasEditor'

const mountDrawing = () =>
  mount(PictionaryDrawing, {
    shallow: true,
    props: {
      isDrawer: true,
      word: 'cat',
      maskedWord: '___',
      roundNumber: 1,
      totalRounds: 2,
      timeLeft: 30
    }
  })

describe('PictionaryDrawing', () => {
  beforeEach(() => localStorage.clear())

  it('keeps the brush size for the next round', () => {
    const first = mountDrawing()
    first.getComponent(CanvasEditor).vm.$emit('update:size', 42)
    first.unmount()
    expect(mountDrawing().getComponent(CanvasEditor).props('size')).toBe(42)
  })
})
