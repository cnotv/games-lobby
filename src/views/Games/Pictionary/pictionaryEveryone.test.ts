import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import PictionaryEveryone from './PictionaryEveryone.vue'
import { CanvasEditor } from '@/components/CanvasEditor'

const mountBoard = (solves: Record<string, string[]> = {}) =>
  mount(PictionaryEveryone, {
    shallow: true,
    props: {
      playerList: [
        { id: 'ann', name: 'Ann', color: '#fff', score: 0 },
        { id: 'bob', name: 'Bob', color: '#fff', score: 0 }
      ],
      localPeerId: 'bob',
      words: { ann: 'cat', bob: 'dog' },
      solves,
      guessLimit: 'many',
      roundNumber: 1,
      totalRounds: 3,
      timeLeft: 30
    }
  })

describe('PictionaryEveryone', () => {
  it('gives every player a canvas but lets you draw only on your own', () => {
    const editors = mountBoard().findAllComponents(CanvasEditor)
    expect(editors.map((editor) => editor.props('interactive'))).toEqual([true, false])
  })

  it('hides the other word until you solve it', () => {
    expect(mountBoard().text()).toContain('___')
    expect(mountBoard({ bob: ['ann'] }).text()).toContain('cat')
  })

  it('shows your own word once, in the banner', () => {
    expect(mountBoard().text().match(/dog/g)).toHaveLength(1)
  })
})
