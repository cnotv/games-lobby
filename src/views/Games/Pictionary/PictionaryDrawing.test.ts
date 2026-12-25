import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import PictionaryDrawing from './PictionaryDrawing.vue'
import { CanvasEditor } from '@/components/CanvasEditor'

const mountDrawing = (overrides: Record<string, unknown> = {}) =>
  mount(PictionaryDrawing, {
    shallow: true,
    props: {
      isDrawer: true,
      canDraw: true,
      word: 'cat',
      maskedWord: '___',
      roundNumber: 1,
      totalRounds: 2,
      timeLeft: 30,
      ...overrides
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

  it('gives a player who already guessed the canvas without undo or clear', () => {
    const editor = mountDrawing({ isDrawer: false, canDraw: true }).getComponent(CanvasEditor)
    expect(editor.props('interactive')).toBe(true)
    expect(editor.props('visibleTools')).not.toContain('clear')
    expect(editor.props('visibleTools')).not.toContain('undo')
  })

  it('leaves the canvas read only for a player who cannot draw', () => {
    const editor = mountDrawing({ isDrawer: false, canDraw: false }).getComponent(CanvasEditor)
    expect(editor.props('interactive')).toBe(false)
    expect(editor.props('showTools')).toBe(false)
  })
})
