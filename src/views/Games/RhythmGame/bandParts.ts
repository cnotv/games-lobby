/**
 * Who plays which part of the song in a band. A part held from the last start stays, the lowest
 * peer id winning one held twice, and everyone else takes a free part. Every peer works this out
 * alike from the same input.
 * @param playerIds - Ids of every player in the room, in any order
 * @param startedParts - The part each player held at the last start, by id
 * @param partNames - The parts the song has, busiest first
 * @returns The part of each player; parts are shared once players outnumber them
 */
export const assignBandParts = (
  playerIds: string[],
  startedParts: Record<string, string>,
  partNames: string[]
): Record<string, string> => {
  if (partNames.length === 0) return {}
  const sortedIds = [...playerIds].sort()
  const picked = sortedIds.reduce<Record<string, string>>((taken, id) => {
    const pick = startedParts[id]
    const isFree = partNames.includes(pick) && !Object.values(taken).includes(pick)
    return isFree ? { ...taken, [id]: pick } : taken
  }, {})
  return sortedIds
    .filter((id) => !(id in picked))
    .reduce((taken, id) => {
      const takenNames = Object.values(taken)
      const freeName = partNames.find((name) => !takenNames.includes(name))
      return { ...taken, [id]: freeName ?? partNames[takenNames.length % partNames.length] }
    }, picked)
}
