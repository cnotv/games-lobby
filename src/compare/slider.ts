const KEYBOARD_STEP = 5
const FULL = 100

/**
 * Lets the handle move the line between the two versions, by pointer or arrow keys.
 * @param stage The element both versions fill. Its `--split` says where the line is.
 * @param handle The handle on the line.
 * @returns A function that moves the line to both sides and back once, to show that it moves.
 */
export const startSlider = (stage: HTMLElement, handle: HTMLElement): (() => void) => {
  let split = FULL / 2
  let isUsed = false
  let demonstration: Animation | undefined
  const moveTo = (percentage: number): void => {
    split = Math.min(FULL, Math.max(0, percentage))
    stage.style.setProperty('--split', `${split}%`)
    handle.setAttribute('aria-valuenow', String(Math.round(split)))
  }

  const stopDemonstration = (): void => {
    isUsed = true
    demonstration?.cancel()
  }

  // The captured pointer keeps reporting here while it is above an iframe.
  handle.addEventListener('pointerdown', (event) => {
    stopDemonstration()
    handle.setPointerCapture(event.pointerId)
  })
  handle.addEventListener('pointermove', (event) => {
    if (!handle.hasPointerCapture(event.pointerId)) return
    const { left, width } = stage.getBoundingClientRect()
    moveTo(((event.clientX - left) / width) * FULL)
  })
  handle.addEventListener('keydown', (event) => {
    stopDemonstration()
    if (event.key === 'ArrowLeft') moveTo(split - KEYBOARD_STEP)
    if (event.key === 'ArrowRight') moveTo(split + KEYBOARD_STEP)
  })
  moveTo(split)

  return () => {
    if (isUsed || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    demonstration = stage.animate(
      ['50%', '15%', '85%', '50%'].map((position) => ({
        '--split': position,
        easing: 'ease-in-out'
      })),
      { duration: 3000, delay: 500 }
    )
  }
}
