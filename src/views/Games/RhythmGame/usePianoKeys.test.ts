import { describe, expect, it, vi } from 'vitest'
import { usePianoKeys } from './usePianoKeys'

const makeKeys = () => {
  const onPress = vi.fn()
  const onRelease = vi.fn()
  return { keys: usePianoKeys({ onPress, onRelease }), onPress, onRelease }
}

describe('held piano keys', () => {
  it('presses the note name of a key and remembers the key itself', () => {
    const { keys, onPress } = makeKeys()

    keys.pressKey(64)

    expect(onPress).toHaveBeenCalledWith(4)
    expect([...keys.heldKeys]).toEqual([64])
  })

  it('keeps a note down until the last octave of it is up', () => {
    const { keys, onRelease } = makeKeys()
    keys.pressKey(60)
    keys.pressKey(72)

    keys.releaseKey(60)
    expect(onRelease).not.toHaveBeenCalled()
    keys.releaseKey(72)

    expect(onRelease).toHaveBeenCalledExactlyOnceWith(0)
  })

  it('ignores the release of a key that is not down', () => {
    const { keys, onRelease } = makeKeys()

    keys.releaseKey(60)

    expect(onRelease).not.toHaveBeenCalled()
  })
})
