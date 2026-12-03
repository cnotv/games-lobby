import { defineStore } from 'pinia'
import { ref } from 'vue'

/** What the player picked for each room, kept while its lobby is rebuilt between rounds. */
export const useLobbyPrivacyStore = defineStore('lobbyPrivacy', () => {
  const choices = ref<Record<string, boolean>>({})
  const remember = (roomId: string, isPrivate: boolean): void => {
    choices.value = { ...choices.value, [roomId]: isPrivate }
  }
  return { choices, remember }
})
