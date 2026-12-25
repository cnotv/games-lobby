type DrawingRightsInput = {
  peerId: string
  drawerId: string
  guessedPeerIds: Set<string>
  guessersDraw: boolean
}

/**
 * Whether a player may put strokes on the shared canvas this round.
 * @param input - The player, the round's drawer, who has guessed, and the room option.
 * @returns True for the drawer, and for a player who has guessed when the option is on.
 */
export const mayDraw = ({
  peerId,
  drawerId,
  guessedPeerIds,
  guessersDraw
}: DrawingRightsInput): boolean =>
  peerId === drawerId || (guessersDraw && guessedPeerIds.has(peerId))
