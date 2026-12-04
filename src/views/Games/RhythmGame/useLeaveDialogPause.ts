/**
 * Pauses a round while a dialog asks whether to leave it, and carries it on once every such dialog
 * has closed. A round already paused stays paused.
 * @param isPlaying - Whether a round is running
 * @param isPaused - Whether the round is paused
 * @param togglePause - Pauses or resumes the round
 * @returns Handler for a dialog opening or closing
 */
export const useLeaveDialogPause = (
  isPlaying: () => boolean,
  isPaused: () => boolean,
  togglePause: () => void
): ((isOpen: boolean) => void) => {
  const dialogs = { open: 0, hasPaused: false }
  return (isOpen) => {
    dialogs.open = Math.max(0, dialogs.open + (isOpen ? 1 : -1))
    if (isOpen && isPlaying() && !isPaused()) {
      dialogs.hasPaused = true
      togglePause()
    } else if (dialogs.open === 0 && dialogs.hasPaused) {
      dialogs.hasPaused = false
      if (isPaused()) togglePause()
    }
  }
}
