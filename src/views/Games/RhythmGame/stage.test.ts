import { describe, expect, it } from 'vitest'
import { LANE_COLORS, PIANO_LANE_COLORS } from './config'
import { buildStageLanes, readTargetTints } from './stage'

describe('stage lanes', () => {
  it('splits a lane view evenly, in the lane colours', () => {
    const lanes = buildStageLanes(['E', 'A'], null, 100)

    expect(lanes.map(({ id, x, width, color }) => [id, x, width, color])).toEqual([
      [0, 0, 50, LANE_COLORS[0]],
      [1, 50, 50, LANE_COLORS[1]]
    ])
  })

  it('makes a lane of every piano key, black ones over the white and only C named', () => {
    const lanes = buildStageLanes([], { lowest: 60, highest: 71 }, 700)

    expect(lanes).toHaveLength(12)
    expect(lanes[0]).toMatchObject({ id: 60, label: 'C4', color: PIANO_LANE_COLORS.white })
    expect(lanes.at(-1)).toMatchObject({ isOverlay: true, label: '' })
    expect(lanes.findIndex((lane) => lane.isOverlay)).toBe(7)
  })

  it('tints held targets and verdicts, the verdict first', () => {
    const flashes = [
      { alpha: 1, result: 'miss' as const, target: 62 },
      { alpha: 1, result: 'good' as const, target: 64 },
      { alpha: 0, result: 'good' as const, target: 65 }
    ]

    expect(readTargetTints([67, 62], flashes)).toEqual({ 67: 'held', 62: 'miss', 64: 'hit' })
  })
})
