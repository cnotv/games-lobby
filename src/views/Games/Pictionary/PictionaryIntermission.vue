<script setup lang="ts">
import { SkipForward } from 'lucide-vue-next'
import type { PictionaryPlayer } from '@/stores/pictionary'
import '@/assets/styles/lobby-ui.scss'

defineProps<{
  playerList: PictionaryPlayer[]
  roundNumber: number
  totalRounds: number
  intermissionLeft: number
  word: string | null
}>()
</script>

<template>
  <section class="pictionary-intermission">
    <p class="pictionary-intermission__title">
      <SkipForward class="lui-inline-icon" aria-hidden="true" />
      Round {{ Math.min(roundNumber + 1, totalRounds) }} of {{ totalRounds }} starting...
    </p>
    <div class="pictionary-intermission__timer">{{ intermissionLeft }}</div>
    <p v-if="word" class="pictionary-intermission__word">
      The word was <strong>{{ word }}</strong>
    </p>
    <ol v-if="playerList.length > 0" class="pictionary-intermission__scores">
      <li v-for="player in playerList" :key="player.id" class="pictionary-intermission__score">
        <span class="pictionary-intermission__dot" :style="{ background: player.color }" />
        <span class="pictionary-intermission__name">{{ player.name }}</span>
        <span class="pictionary-intermission__points">{{ player.score }}</span>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.pictionary-intermission {
  grid-area: main;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  align-items: center;
  justify-content: center;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
}

.pictionary-intermission__title {
  font-size: var(--lui-text-medium);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-align: center;
  text-transform: uppercase;
  margin: 0;
}

.pictionary-intermission__timer {
  font-size: var(--lui-text-important);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  font-variant-numeric: tabular-nums;
}

.pictionary-intermission__word {
  font-size: var(--lui-text-small);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  margin: 0;
}

.pictionary-intermission__scores {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  margin: var(--spacing-3) 0 0;
  padding: 0;
  list-style: none;
  min-width: min(20rem, 100%);
  max-width: 100%;
}

.pictionary-intermission__score {
  display: flex;
  gap: var(--spacing-2);
  align-items: center;
  font-size: var(--lui-text-small);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
}

.pictionary-intermission__dot {
  flex: none;
  width: 0.9em;
  height: 0.9em;
  border-radius: 50%;
}

.pictionary-intermission__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pictionary-intermission__points {
  font-variant-numeric: tabular-nums;
}
</style>
