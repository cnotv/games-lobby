import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { useMidiPianoController } from './useMidiPianoController'

type FakeInput = { onmidimessage: ((event: { data: Uint8Array }) => void) | null }

const fakeAccess = (inputs: FakeInput[]) => ({
  inputs: new Map(inputs.map((input, index) => [String(index), input])),
  onstatechange: null as (() => void) | null
})

const mountController = () => {
  const onPress = vi.fn()
  const onRelease = vi.fn()
  let controller!: ReturnType<typeof useMidiPianoController>
  const wrapper = mount(
    defineComponent({
      setup() {
        controller = useMidiPianoController({ instrument: 'piano', onPress, onRelease })
        return () => h('div')
      }
    })
  )
  return { controller, wrapper, onPress, onRelease }
}

const send = (input: FakeInput, ...bytes: number[]): void =>
  input.onmidimessage?.({ data: new Uint8Array(bytes) })

describe('MIDI piano controller', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('presses and releases the lane of a played key and names the note', async () => {
    // Arrange
    const input: FakeInput = { onmidimessage: null }
    vi.stubGlobal('navigator', { requestMIDIAccess: async () => fakeAccess([input]) })
    const { controller, onPress, onRelease } = mountController()

    // Act: middle C down on channel 2, then up as a note on with no velocity
    await controller.start()
    send(input, 0x91, 60, 100)
    send(input, 0x91, 60, 0)

    // Assert
    expect(controller.status.value).toBe('connected')
    expect(controller.lastPlayedNote.value?.label).toBe('C4')
    expect(onPress).toHaveBeenCalledWith(0)
    expect(onRelease).toHaveBeenCalledWith(0)
  })

  it('keeps a lane down until the last key on it is up', async () => {
    const input: FakeInput = { onmidimessage: null }
    vi.stubGlobal('navigator', { requestMIDIAccess: async () => fakeAccess([input]) })
    const { controller, onRelease } = mountController()
    await controller.start()

    send(input, 0x90, 60, 100)
    send(input, 0x90, 61, 100)
    send(input, 0x80, 60, 0)
    expect(onRelease).not.toHaveBeenCalled()
    send(input, 0x80, 61, 0)

    expect(onRelease).toHaveBeenCalledTimes(1)
  })

  it('ignores messages that are not notes', async () => {
    const input: FakeInput = { onmidimessage: null }
    vi.stubGlobal('navigator', { requestMIDIAccess: async () => fakeAccess([input]) })
    const { controller, onPress } = mountController()
    await controller.start()

    send(input, 0xb0, 64, 127)
    send(input, 0xf8)

    expect(onPress).not.toHaveBeenCalled()
  })

  it('waits for a keyboard and picks it up when plugged in', async () => {
    const access = fakeAccess([])
    vi.stubGlobal('navigator', { requestMIDIAccess: async () => access })
    const { controller, onPress } = mountController()
    await controller.start()
    expect(controller.status.value).toBe('no-device')

    const input: FakeInput = { onmidimessage: null }
    access.inputs.set('late', input)
    access.onstatechange?.()
    send(input, 0x90, 60, 100)

    expect(controller.status.value).toBe('connected')
    expect(onPress).toHaveBeenCalled()
  })

  it('stops listening when the round closes', async () => {
    const input: FakeInput = { onmidimessage: null }
    vi.stubGlobal('navigator', { requestMIDIAccess: async () => fakeAccess([input]) })
    const { controller, wrapper } = mountController()
    await controller.start()

    wrapper.unmount()
    await flushPromises()

    expect(input.onmidimessage).toBeNull()
  })

  it.each([
    ['unsupported', {}],
    ['denied', { requestMIDIAccess: async () => Promise.reject(new Error('SecurityError')) }]
  ])('reports %s', async (expected, fakeNavigator) => {
    vi.stubGlobal('navigator', fakeNavigator)
    const { controller } = mountController()

    await controller.start()

    expect(controller.status.value).toBe(expected)
  })
})
