import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createBassMidi } from '@webgamekit/bass-midi'
import type { BassMidiOptions } from '@webgamekit/bass-midi'
import { useBassMidiController } from './useBassMidiController'

const synth = vi.hoisted(() => ({ prepare: vi.fn(), noteOn: vi.fn(), noteOff: vi.fn() }))

vi.mock('@webgamekit/bass-midi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@webgamekit/bass-midi')>()),
  createBassMidi: vi.fn()
}))
vi.mock('@webgamekit/strudel-editor/helpers', () => ({
  readBassStringSetup: () => ({ model: null, stringGuessMs: 85 }),
  createBassSynthPlayer: () => synth
}))

const mountController = () => {
  const controller: { current?: ReturnType<typeof useBassMidiController> } = {}
  mount(
    defineComponent({
      setup: () => {
        controller.current = useBassMidiController({
          instrument: 'bass',
          playback: { monitorVolume: 12, synthVolume: 1 },
          onPress: vi.fn(),
          onRelease: vi.fn()
        })
        return () => h('div')
      }
    })
  )
  return controller
}

describe('useBassMidiController', () => {
  beforeEach(() => {
    vi.mocked(createBassMidi).mockReset()
    vi.mocked(createBassMidi).mockResolvedValue({ stop: vi.fn() } as never)
  })

  it('plays the bass back as the lobby set it, raw and on the synth', async () => {
    // Arrange
    const controller = mountController()

    // Act
    await controller.current?.start()
    const options = vi.mocked(createBassMidi).mock.calls[0][0] as BassMidiOptions
    options.onNoteOn?.({ midi: 28, time: 0, velocity: 0.5 })
    options.onNoteOff?.({ midi: 28, time: 0, velocity: 0.5, duration: 0.2 })

    // Assert
    expect(options.monitorVolume).toBe(12)
    expect(synth.prepare).toHaveBeenCalled()
    expect(synth.noteOn).toHaveBeenCalledWith(28, 0.5)
    expect(synth.noteOff).toHaveBeenCalled()
  })
})
