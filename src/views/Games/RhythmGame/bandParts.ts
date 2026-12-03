/**
 * Who plays which part of the song in a band. A pick holds, the lowest peer id winning one picked
 * twice, and everyone else takes a free part. Every peer works this out alike from the same picks.
 * @param playerIds - Ids of every player in the room, in any order
 * @param picks - The part each player asked for, by id
 * @param partNames - The parts the song has, busiest first
 * @returns The part of each player; parts are shared once players outnumber them
 */
export const assignBandParts = (
  playerIds: string[],
  picks: Record<string, string>,
  partNames: string[]
): Record<string, string> => {
  if (partNames.length === 0) return {}
  const sortedIds = [...playerIds].sort()
  const picked = sortedIds.reduce<Record<string, string>>((taken, id) => {
    const pick = picks[id]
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
