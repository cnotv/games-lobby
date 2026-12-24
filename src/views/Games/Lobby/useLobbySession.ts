import { ref, onUnmounted, watch } from 'vue'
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
import { normalizeAvatar } from '@/components/Avatar/avatarConfig'
import { useAvatarStore } from '@/stores/avatar'
import { useLobbyStore } from '@/stores/lobby'
import type { AvatarConfig } from '@/types/avatar'
import type { LobbyPlayer, LobbyRoom } from '@/types/lobby'
import { LOBBY_CHANNEL, REANNOUNCE_MS } from './constants'
import { P2P_CONFIG } from '@/config/p2p'

const HELLO_CHANNEL = 'lb-hello'
const CHAT_CHANNEL = 'lb-chat'
const ROOM_CHANNEL = 'lb-room'
const RETRACT_CHANNEL = 'lb-room-retract'

type HelloPayload = { name: string; color: string; avatar?: AvatarConfig }
type RetractPayload = { id: string }

/**
 * Manage the lobby's P2P session: the player's profile, chat, and the room they host.
 * @param initialName The player's name when the session starts
 * @param initialColor The player's colour when the session starts
 * @returns The local peer id, the hosted room, and the actions on both
 */
export const useLobbySession = (initialName: string, initialColor: string) => {
  const store = useLobbyStore()
  const avatarStore = useAvatarStore()
  const session = ref<P2PSession | null>(null)
  const localPeerId = ref('')
  const ownRoom = ref<LobbyRoom | null>(null)
  let reannounceTimer: ReturnType<typeof setInterval> | null = null

  const currentName = ref(initialName)
  const currentColor = ref(initialColor)

  const ownProfile = (): HelloPayload => ({
    name: currentName.value,
    color: currentColor.value,
    avatar: avatarStore.avatar
  })

  const announceProfile = (): void => {
    store.upsertPlayer({ id: localPeerId.value, ...ownProfile() })
    if (session.value) p2pSendData(session.value, HELLO_CHANNEL, ownProfile())
  }

  const announceRoom = (target: P2PSession, room: LobbyRoom): void => {
    if (!room.isHidden) p2pSendData(target, ROOM_CHANNEL, room)
  }

  const systemMessage = (text: string): void => {
    store.appendMessage({
      id: crypto.randomUUID(),
      senderId: 'system',
      senderName: 'System',
      text,
      timestamp: Date.now(),
      kind: 'system'
    })
  }

  const init = (): void => {
    if (!p2pIsSupported()) return
    const joined = p2pJoin(LOBBY_CHANNEL, P2P_CONFIG)
    session.value = joined
    localPeerId.value = joined.peerId

    announceProfile()

    p2pOnPeerJoin(joined, () => {
      p2pSendData(joined, HELLO_CHANNEL, ownProfile())
      if (ownRoom.value) announceRoom(joined, ownRoom.value)
    })

    p2pOnPeerLeave(joined, (peerId) => {
      const player = store.players[peerId]
      if (player) systemMessage(`${player.name} left the lobby`)
      store.removePlayer(peerId)
      store.removeRoomsByHost(peerId)
    })

    p2pOnData<HelloPayload>(joined, HELLO_CHANNEL, (payload, peerId) => {
      const isNew = !store.players[peerId]
      store.upsertPlayer({
        id: peerId,
        name: payload.name,
        color: payload.color,
        avatar: normalizeAvatar(payload.avatar)
      })
      if (isNew) systemMessage(`${payload.name} joined the lobby`)
    })

    p2pOnData<ChatMessage>(joined, CHAT_CHANNEL, (message) => {
      store.appendMessage(message)
    })

    p2pOnData<LobbyRoom>(joined, ROOM_CHANNEL, (room) => {
      store.upsertRoom(room)
    })

    p2pOnData<RetractPayload>(joined, RETRACT_CHANNEL, (payload) => {
      store.removeRoom(payload.id)
    })

    reannounceTimer = setInterval(() => {
      if (ownRoom.value && session.value) announceRoom(session.value, ownRoom.value)
    }, REANNOUNCE_MS)
  }

  const sendChat = (text: string): void => {
    if (!session.value) return
    const message = chatMessageCreate(localPeerId.value, currentName.value, text)
    if (!message) return
    store.appendMessage(message)
    p2pSendData(session.value, CHAT_CHANNEL, message)
  }

  const updateProfile = (name: string, color: string): void => {
    currentName.value = name
    currentColor.value = color
    announceProfile()
  }

  // The editor is also inside each game's panel, which knows nothing of the lobby session.
  watch(
    () => avatarStore.avatar,
    () => {
      if (session.value) announceProfile()
    }
  )

  const createRoom = (room: LobbyRoom): void => {
    ownRoom.value = room
    store.upsertRoom(room)
    if (session.value && !room.isHidden) announceRoom(session.value, room)
  }

  const closeRoom = (): void => {
    if (!ownRoom.value || !session.value) return
    p2pSendData(session.value, RETRACT_CHANNEL, { id: ownRoom.value.id })
    store.removeRoom(ownRoom.value.id)
    ownRoom.value = null
  }

  const toggleRoomVisibility = (): void => {
    if (!ownRoom.value || !session.value) return
    const updated = { ...ownRoom.value, isHidden: !ownRoom.value.isHidden }
    ownRoom.value = updated
    store.upsertRoom(updated)
    if (updated.isHidden) {
      p2pSendData(session.value, RETRACT_CHANNEL, { id: updated.id })
    } else {
      announceRoom(session.value, updated)
    }
  }

  const updateRoomPlayers = (players: LobbyPlayer[]): void => {
    if (!ownRoom.value || !session.value) return
    const updated = { ...ownRoom.value, players }
    ownRoom.value = updated
    store.upsertRoom(updated)
    if (!updated.isHidden) announceRoom(session.value, updated)
  }

  const destroy = (): void => {
    if (reannounceTimer !== null) clearInterval(reannounceTimer)
    closeRoom()
    if (session.value) p2pLeave(session.value)
    session.value = null
    store.reset()
  }

  onUnmounted(destroy)

  return {
    localPeerId,
    ownRoom,
    init,
    sendChat,
    updateProfile,
    createRoom,
    closeRoom,
    toggleRoomVisibility,
    updateRoomPlayers
  }
}
