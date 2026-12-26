import type { ScreenTilt } from './types'

const CALIBRATION_STORAGE_KEY = 'tilt-maze-calibration'

export const LEVEL_CALIBRATION: ScreenTilt = { tiltX: 0, tiltZ: 0 }

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

/**
 * The lean the player calibrated at, from local storage.
 * @returns The stored offset, or a level one when none is stored or storage is unavailable
 */
export const loadCalibration = (): ScreenTilt => {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(CALIBRATION_STORAGE_KEY) ?? '')
    if (typeof stored !== 'object' || stored === null) return LEVEL_CALIBRATION
    const { tiltX, tiltZ } = stored as Record<string, unknown>
    return isFiniteNumber(tiltX) && isFiniteNumber(tiltZ) ? { tiltX, tiltZ } : LEVEL_CALIBRATION
  } catch {
    return LEVEL_CALIBRATION
  }
}

/**
 * Remember the lean to treat as level.
 * @param offset The lean at the moment of calibrating
 */
export const saveCalibration = (offset: ScreenTilt): void => {
  try {
    window.localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(offset))
  } catch {
    // Private mode: the calibration then lasts only for this visit.
  }
}
