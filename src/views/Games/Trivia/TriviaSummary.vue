<script setup lang="ts">
import { LobbyUIButton } from '@/components/LobbyUI'
import '@/assets/styles/lobby-ui.scss'
import type { TriviaPlayer } from '@/stores/trivia'

defineProps<{
  playerList: TriviaPlayer[]
  winnerId: string | null
  localPeerId: string
  isHost: boolean
}>()

const emit = defineEmits<{
  restart: []
  leaveRoom: []
}>()
</script>

<template>
  <section class="trivia-summary lui-slide-in">
    <h2 class="trivia-summary__title">Results</h2>

    <ol class="trivia-summary__list lui-slide-in--2">
      <li
        v-for="(player, index) in playerList"
        :key="player.id"
        class="trivia-summary__row"
        :class="{ 'trivia-summary__row--winner': player.id === winnerId }"
      >
        <span>{{ index + 1 }}</span>
        <span class="trivia-summary__name">
          <span class="trivia-summary__dot" :style="{ background: player.color }" />
          {{ player.name }}{{ player.id === localPeerId ? ' (you)' : '' }}
        </span>
        <span>{{ player.score }}</span>
      </li>
    </ol>

    <div class="trivia-summary__actions lui-slide-in--3">
      <LobbyUIButton v-if="isHost" variant="cta" @click="emit('restart')">Play again</LobbyUIButton>
      <p v-else class="trivia-summary__waiting">Waiting for the host</p>
      <LobbyUIButton variant="ghost" @click="emit('leaveRoom')">Leave</LobbyUIButton>
    </div>
  </section>
</template>

<style scoped>
.trivia-summary {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-4);
  width: min(100%, 32rem);
  padding: var(--spacing-3);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
}

.trivia-summary__title {
  margin: 0;
  font-size: var(--lui-text-important);
  font-weight: 400;
}

.trivia-summary__list {
  width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.trivia-summary__row {
  display: grid;
  grid-template-columns: 2rem 1fr auto;
  gap: var(--spacing-2);
  padding: var(--spacing-2) var(--spacing-3);
  border: 3px solid var(--lui-stroke-faint);
  border-radius: var(--lui-radius-sketch);
  font-size: var(--lui-text-small);
}

.trivia-summary__row--winner {
  border-color: var(--lui-focus-color);
}

.trivia-summary__name {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
}

.trivia-summary__dot {
  width: 0.8rem;
  height: 0.8rem;
  border-radius: 50%;
}

.trivia-summary__actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-3);
}

.trivia-summary__waiting {
  margin: 0;
  font-size: var(--lui-text-small);
}
</style>
