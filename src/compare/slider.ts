const KEYBOARD_STEP = 5
const FULL = 100

/**
 * Lets the handle move the line between the two versions, by pointer or arrow keys.
 * @param stage The element both versions fill. Its `--split` says where the line is.
 * @param handle The handle on the line.
 */
export const startSlider = (stage: HTMLElement, handle: HTMLElement): void => {
  let split = FULL / 2
  const moveTo = (percentage: number): void => {
    split = Math.min(FULL, Math.max(0, percentage))
    stage.style.setProperty('--split', `${split}%`)
    handle.setAttribute('aria-valuenow', String(Math.round(split)))
  }

  // The captured pointer keeps reporting here while it is above an iframe.
  handle.addEventListener('pointerdown', (event) => handle.setPointerCapture(event.pointerId))
  handle.addEventListener('pointermove', (event) => {
    if (!handle.hasPointerCapture(event.pointerId)) return
    const { left, width } = stage.getBoundingClientRect()
    moveTo(((event.clientX - left) / width) * FULL)
  })
  handle.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') moveTo(split - KEYBOARD_STEP)
    if (event.key === 'ArrowRight') moveTo(split + KEYBOARD_STEP)
  })
  moveTo(split)
}
