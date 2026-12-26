import type { ScreenTilt, TiltCalibration } from './types'

const CALIBRATION_STORAGE_KEY = 'tilt-maze-calibration-v3'

export const LEVEL_CALIBRATION: TiltCalibration = {
  level: { tiltX: 0, tiltZ: 0 },
  reach: 0
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const isScreenTilt = (value: unknown): value is ScreenTilt =>
  typeof value === 'object' &&
  value !== null &&
  isFiniteNumber((value as Record<string, unknown>).tiltX) &&
  isFiniteNumber((value as Record<string, unknown>).tiltZ)

/**
 * The calibration the player made, from local storage.
 * @returns The stored calibration, or an uncalibrated one when none is stored or it is unreadable
 */
export const loadCalibration = (): TiltCalibration => {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(CALIBRATION_STORAGE_KEY) ?? '')
    if (typeof stored !== 'object' || stored === null) return LEVEL_CALIBRATION
    const { level, reach } = stored as Record<string, unknown>
    return isScreenTilt(level) && isFiniteNumber(reach) ? { level, reach } : LEVEL_CALIBRATION
  } catch {
    return LEVEL_CALIBRATION
  }
}

/**
 * Remember a calibration.
 * @param calibration What to keep
 */
export const saveCalibration = (calibration: TiltCalibration): void => {
  try {
    window.localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(calibration))
  } catch {
    // Private mode: the calibration then lasts only for this visit.
  }
}

/**
 * Build a calibration from the two poses the player held.
 *
 * Only the front to back axis is measured, top or bottom alike: the distance from level is the
 * reach, and the caller applies it to every direction.
 * @param level The pose that counts as level
 * @param extreme The furthest the player will tip toward the top or bottom edge
 * @returns The calibration
 */
export const buildCalibration = (level: ScreenTilt, extreme: ScreenTilt): TiltCalibration => ({
  level,
  reach: Math.abs(extreme.tiltZ - level.tiltZ)
})
