import { ref, computed, onUnmounted } from 'vue'
import {
  p2pJoin,
  p2pLeave,
  p2pOnPeerJoin,
  p2pOnPeerLeave,
  p2pSendData,
  p2pOnData,
  p2pIsSupported,
  type P2PSession
} from '@webgamekit/multiplayer-p2p'
import { chatMessageCreate, type ChatMessage } from '@webgamekit/chat'
import { useTriviaStore } from '@/stores/trivia'
import { P2P_CONFIG } from '@/config/p2p'
import { REANNOUNCE_DELAY_MS } from './constants'
import {
  applyConfig,
  applyEnd,
  applyQuestion,
  applyReveal,
  applyStart,
  buildConfig
} from './triviaApply'
import {
  ANSWERED_CHANNEL,
  ANSWER_CHANNEL,
  AVATAR_CHANNEL,
  CHAT_CHANNEL,
  CONFIG_CHANNEL,
  END_CHANNEL,
  HELLO_CHANNEL,
  HINT_CHANNEL,
  HINT_REQUEST_CHANNEL,
  QUESTION_CHANNEL,
  REVEAL_CHANNEL,
  START_CHANNEL,
  sendToPeers
} from './triviaChannels'
import {
  clearHostTimer,
  createHostGame,
  finishIfAllAnswered,
  handleHintRequest,
  recordAnswer,
  startGame,
  systemMessage
} from './triviaHost'
import type {
  TriviaAnswerPayload,
  TriviaConfigPayload,
  TriviaContext,
  TriviaEndPayload,
  TriviaHintPayload,
  TriviaQuestionPayload,
  TriviaRevealPayload,
  TriviaSessionOptions,
  TriviaStartPayload
} from './types'

const announceProfile = (context: TriviaContext): void => {
  const { name, color } = context.options
  sendToPeers(context, AVATAR_CHANNEL, { name, color })
}

const announceSelf = (context: TriviaContext, joined: P2PSession): void => {
  const { name, color } = context.options
  context.store.upsertPlayer({ id: joined.peerId, name, color })
  p2pSendData(joined, AVATAR_CHANNEL, { name, color })
  setTimeout(() => p2pSendData(joined, AVATAR_CHANNEL, { name, color }), REANNOUNCE_DELAY_MS)
}

const handlePeerLeave = (context: TriviaContext, peerId: string): void => {
  const { store } = context
  const player = store.players[peerId]
  const wasHost = store.hostId === peerId
  if (player) store.appendMessage(systemMessage(`${player.name} left the game`))
  store.removePlayer(peerId)
  const isRunning = store.phase === 'question' || store.phase === 'reveal'
  // The dealt questions lived only on the old host, so the game cannot go on without it.
  if (isRunning && (wasHost || store.playerList.length === 0)) {
    clearHostTimer(context)
    store.winnerId = store.playerList[0]?.id ?? null
    store.phase = 'summary'
    return
  }
  finishIfAllAnswered(context)
}

const bindPeerEvents = (context: TriviaContext, joined: P2PSession): void => {
  const { store, isHost } = context
  p2pOnPeerJoin(joined, (peerId) => {
    announceProfile(context)
    p2pSendData(joined, HELLO_CHANNEL, { id: peerId })
    if (isHost.value) p2pSendData(joined, CONFIG_CHANNEL, buildConfig(store))
  })
  p2pOnPeerLeave(joined, (peerId) => handlePeerLeave(context, peerId))
  p2pOnData<{ id: string }>(joined, HELLO_CHANNEL, () => announceProfile(context))
  p2pOnData<{ name: string; color: string }>(joined, AVATAR_CHANNEL, (payload, peerId) => {
    store.upsertPlayer({ id: peerId, name: payload.name, color: payload.color })
  })
  p2pOnData<TriviaConfigPayload>(joined, CONFIG_CHANNEL, (payload) => applyConfig(store, payload))
  p2pOnData<ChatMessage>(joined, CHAT_CHANNEL, (message) => store.appendMessage(message))
}

const bindGameEvents = (context: TriviaContext, joined: P2PSession): void => {
  const { store, localPeerId } = context
  p2pOnData<TriviaStartPayload>(joined, START_CHANNEL, (payload) => applyStart(store, payload))
  p2pOnData<TriviaQuestionPayload>(joined, QUESTION_CHANNEL, (payload) =>
    applyQuestion(store, payload)
  )
  p2pOnData<TriviaAnswerPayload>(joined, ANSWER_CHANNEL, (payload, peerId) => {
    recordAnswer(context, peerId, payload.optionIndex)
  })
  p2pOnData<{ playerId: string }>(joined, ANSWERED_CHANNEL, (payload) => {
    store.answeredPlayers = { ...store.answeredPlayers, [payload.playerId]: true }
  })
  p2pOnData<{ playerId: string }>(joined, HINT_REQUEST_CHANNEL, (_payload, peerId) => {
    handleHintRequest(context, peerId)
  })
  p2pOnData<TriviaHintPayload>(joined, HINT_CHANNEL, (payload) => {
    if (payload.playerId === localPeerId.value) store.removedOptions = payload.removed
  })
  p2pOnData<TriviaRevealPayload>(joined, REVEAL_CHANNEL, (payload) => applyReveal(store, payload))
  p2pOnData<TriviaEndPayload>(joined, END_CHANNEL, (payload) => applyEnd(store, payload))
}

const joinRoom = (context: TriviaContext, roomId: string): void => {
  if (!p2pIsSupported()) return
  const joined = p2pJoin(roomId, P2P_CONFIG)
  context.session.value = joined
  context.localPeerId.value = joined.peerId
  announceSelf(context, joined)
  bindPeerEvents(context, joined)
  bindGameEvents(context, joined)
}

const leaveRoom = (context: TriviaContext): void => {
  clearHostTimer(context)
  if (context.session.value) {
    p2pLeave(context.session.value)
    context.session.value = null
  }
  context.store.reset()
}

/**
 * Manage a Trivia session: peers, chat and the question lifecycle. The host deals the questions,
 * keeps the right answers and scores every answer; the others only ever see a question's text
 * and options, and the right answer once the round is revealed.
 * @param options - Session configuration.
 * @returns Session controls for the consuming view.
 */
export const useTriviaSession = (options: TriviaSessionOptions) => {
  const store = useTriviaStore()
  const session = ref<P2PSession | null>(null)
  const localPeerId = ref('')
  const isHost = computed(() => store.hostId === localPeerId.value && localPeerId.value !== '')
  const context: TriviaContext = {
    options,
    store,
    session,
    localPeerId,
    isHost,
    game: createHostGame()
  }

  const submitAnswer = (optionIndex: number): void => {
    const isOpen = store.phase === 'question' && store.myPick < 0
    if (!isOpen || !localPeerId.value) return
    store.myPick = optionIndex
    store.answeredPlayers = { ...store.answeredPlayers, [localPeerId.value]: true }
    if (isHost.value) recordAnswer(context, localPeerId.value, optionIndex)
    else
      sendToPeers<TriviaAnswerPayload>(context, ANSWER_CHANNEL, {
        playerId: localPeerId.value,
        optionIndex
      })
  }

  const requestHint = (): void => {
    const isAvailable = store.hintsEnabled && !store.hintUsed && store.myPick < 0
    if (!isAvailable || store.phase !== 'question') return
    store.hintUsed = true
    if (isHost.value) handleHintRequest(context, localPeerId.value)
    else sendToPeers(context, HINT_REQUEST_CHANNEL, { playerId: localPeerId.value })
  }

  const broadcastChat = (text: string): void => {
    const message = chatMessageCreate(localPeerId.value, options.name, text)
    if (!message || !session.value) return
    store.appendMessage(message)
    sendToPeers(context, CHAT_CHANNEL, message)
  }

  const updateProfile = (name: string, color: string): void => {
    options.name = name
    options.color = color
    store.upsertPlayer({ id: localPeerId.value, name, color })
    announceProfile(context)
  }

  const reconnect = (newRoomId: string): void => {
    leaveRoom(context)
    joinRoom(context, newRoomId)
  }

  onUnmounted(() => leaveRoom(context))

  return {
    localPeerId,
    isHost,
    init: () => joinRoom(context, options.roomId),
    reconnect,
    startGame: () => startGame(context),
    submitAnswer,
    requestHint,
    broadcastChat,
    broadcastConfig: () => {
      if (isHost.value) sendToPeers(context, CONFIG_CHANNEL, buildConfig(store))
    },
    updateProfile
  }
}
