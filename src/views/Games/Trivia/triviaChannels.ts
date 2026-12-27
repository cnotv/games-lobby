import { p2pSendData } from '@webgamekit/multiplayer-p2p'
import type { TriviaContext } from './types'

type SendablePayload = Parameters<typeof p2pSendData>[2]

export const HELLO_CHANNEL = 'tv-hello'
export const AVATAR_CHANNEL = 'tv-avatar'
export const CONFIG_CHANNEL = 'tv-config'
export const START_CHANNEL = 'tv-start'
export const QUESTION_CHANNEL = 'tv-question'
export const ANSWER_CHANNEL = 'tv-answer'
export const ANSWERED_CHANNEL = 'tv-answered'
export const HINT_REQUEST_CHANNEL = 'tv-hint-request'
export const HINT_CHANNEL = 'tv-hint'
export const REVEAL_CHANNEL = 'tv-reveal'
export const END_CHANNEL = 'tv-end'
export const CHAT_CHANNEL = 'tv-chat'

/**
 * Send one message to every other player, when a session is open.
 * @param context - The session context.
 * @param channel - The channel name.
 * @param payload - What to send.
 */
export const sendToPeers = <Payload extends SendablePayload>(
  context: TriviaContext,
  channel: string,
  payload: Payload
): void => {
  if (context.session.value) p2pSendData(context.session.value, channel, payload)
}
