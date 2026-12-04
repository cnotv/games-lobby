const MILLISECONDS_PER_SECOND = 1000

/**
 * Plays a backing track at a share of its speed, in time with a scheduler's clock. Playing it
 * slower also lowers it, the way a slowed record sounds, so the notes scheduled beside it are
 * lowered by the same rate to stay in tune.
 * @param context - The audio context the scheduler plays on
 * @param recording - The decoded recording
 * @param volume - Playback volume, 1 for as recorded
 * @param elapsedMs - The scheduler's clock in milliseconds; negative before the song starts
 * @param tempoRate - Share of full speed, 1 for as recorded
 * @returns The playing source, to stop it
 */
export const startSlowedBacking = (
  context: AudioContext,
  recording: AudioBuffer,
  volume: number,
  elapsedMs: number,
  tempoRate: number
): AudioBufferSourceNode => {
  const source = context.createBufferSource()
  const gain = context.createGain()
  source.buffer = recording
  source.playbackRate.value = tempoRate
  gain.gain.value = volume
  source.connect(gain)
  gain.connect(context.destination)
  const elapsedSeconds = elapsedMs / MILLISECONDS_PER_SECOND
  // Before the song starts the track waits; once it has started it joins at the matching point.
  if (elapsedSeconds >= 0) source.start(context.currentTime, elapsedSeconds * tempoRate)
  else source.start(context.currentTime - elapsedSeconds)
  return source
}
