<script setup lang="ts">
import { SkipForward } from 'lucide-vue-next'
import '@/assets/styles/lobby-ui.scss'

defineProps<{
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
</style>
