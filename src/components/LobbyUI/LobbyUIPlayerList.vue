<script setup lang="ts">
import PlayerAvatar from '@/components/Avatar/PlayerAvatar.vue'
import type { LobbyPlayer } from '@/types/lobbyWizard'

defineProps<{
  players: LobbyPlayer[]
  isHost: boolean
}>()
</script>

<template>
  <div class="lui-players">
    <span class="lui-players__count">
      {{ players.length }} {{ isHost ? 'ready' : 'in room' }}
    </span>
    <PlayerAvatar
      v-for="player in players"
      :key="player.id"
      class="lui-players__avatar"
      :player-id="player.id"
      :color="player.color"
      :label="player.name"
    />
  </div>
</template>

<style scoped>
.lui-players {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
}

.lui-players__count {
  font-family: var(--lui-font);
  font-weight: 900;
  font-size: var(--lui-text-medium);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.lui-players__avatar {
  width: 2.25rem;
}
</style>
