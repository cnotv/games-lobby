import type { ScreenTilt, TiltCalibration } from './types'

const CALIBRATION_STORAGE_KEY = 'tilt-maze-calibration-v2'

export const LEVEL_CALIBRATION: TiltCalibration = {
  level: { tiltX: 0, tiltZ: 0 },
  reachForward: 0,
  reachBack: 0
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
    const { level, reachForward, reachBack } = stored as Record<string, unknown>
    return isScreenTilt(level) && isFiniteNumber(reachForward) && isFiniteNumber(reachBack)
      ? { level, reachForward, reachBack }
      : LEVEL_CALIBRATION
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
 * Build a calibration from the three poses the player held.
 *
 * The two extremes are told apart by which side of level they fall on, not by the order they
 * were taken, so tipping back first still reads correctly.
 * @param level The pose that counts as level
 * @param firstExtreme The first extreme the player held
 * @param secondExtreme The second extreme the player held
 * @returns The calibration
 */
export const buildCalibration = (
  level: ScreenTilt,
  firstExtreme: ScreenTilt,
  secondExtreme: ScreenTilt
): TiltCalibration => {
  const offsets = [firstExtreme, secondExtreme].map((extreme) => extreme.tiltZ - level.tiltZ)
  return {
    level,
    reachForward: Math.abs(Math.min(0, ...offsets)),
    reachBack: Math.max(0, ...offsets)
  }
}
