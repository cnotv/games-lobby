import { describe, expect, it } from 'vitest'
import { HOLD_END_GAP_PX, NOTE_HEIGHT, NOTE_SPEED_PX_PER_MS } from './config'
import { readNoteBar } from './noteBar'

const LINE_Y = 500
const tap = { lane: 0 as const, midiNote: 40, time: 1000 }

describe('note bar', () => {
  it('ends on the line when the note is due', () => {
    expect(readNoteBar(tap, 1000, LINE_Y)).toEqual({ top: LINE_Y - NOTE_HEIGHT, bottom: LINE_Y })
  })

  it('stays on the line while a note waits past its time', () => {
    expect(readNoteBar(tap, 1120, LINE_Y)).toEqual({ top: LINE_Y - NOTE_HEIGHT, bottom: LINE_Y })
  })

  it('stretches a hold up to its end, short of the next note', () => {
    const hold = { ...tap, durationMs: 1000 }

    expect(readNoteBar(hold, 1000, LINE_Y).top).toBe(
      LINE_Y - 1000 * NOTE_SPEED_PX_PER_MS + HOLD_END_GAP_PX
    )
  })

  it('keeps a hold that is nearly over a whole note high', () => {
    const hold = { ...tap, durationMs: 1000 }

    expect(readNoteBar(hold, 1990, LINE_Y)).toEqual({ top: LINE_Y - NOTE_HEIGHT, bottom: LINE_Y })
  })
})
