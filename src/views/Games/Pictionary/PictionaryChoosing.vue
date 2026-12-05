<script setup lang="ts">
import { Palette, Sparkles, Timer } from 'lucide-vue-next'
import '@/assets/styles/lobby-ui.scss'
import { dictionaryGetDefinition } from '@webgamekit/dictionary'
import type { PictionaryPlayer } from '@/stores/pictionary'

defineProps<{
  isDrawer: boolean
  drawerId: string
  choices: string[]
  timeLeft: number
  playerList: PictionaryPlayer[]
}>()

const emit = defineEmits<{
  pickWord: [word: string]
}>()

const drawerName = (playerList: PictionaryPlayer[], drawerId: string): string =>
  playerList.find((p) => p.id === drawerId)?.name ?? ''
</script>

<template>
  <section class="pictionary-choosing">
    <p class="pictionary-choosing__title">
      <span v-if="isDrawer">
        <Palette class="lui-inline-icon" aria-hidden="true" /> Pick a word to draw!
      </span>
      <span v-else>
        <Sparkles class="lui-inline-icon" aria-hidden="true" />
        {{ drawerName(playerList, drawerId) }} is picking a word...
      </span>
      <span class="pictionary-choosing__timer">
        <Timer class="lui-inline-icon" aria-hidden="true" /> {{ timeLeft }}s
      </span>
    </p>
    <div v-if="isDrawer" class="pictionary-choosing__choices">
      <button
        v-for="(choice, index) in choices"
        :key="choice"
        class="pictionary-choosing__choice-btn"
        :class="`pictionary-choosing__choice-btn--${index % 3}`"
        type="button"
        @click="emit('pickWord', choice)"
      >
        <span class="pictionary-choosing__choice-word">{{ choice }}</span>
        <span v-if="dictionaryGetDefinition(choice)" class="pictionary-choosing__choice-def">{{
          dictionaryGetDefinition(choice)
        }}</span>
      </button>
    </div>
    <div v-else class="pictionary-choosing__choices pictionary-choosing__choices--placeholder">
      <div
        v-for="n in 3"
        :key="n"
        class="pictionary-choosing__choice-btn pictionary-choosing__choice-btn--ghost"
      >
        ?
      </div>
    </div>
  </section>
</template>

<style scoped>
.pictionary-choosing {
  grid-area: main;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4, 1.5rem);
  align-items: center;
  justify-content: safe center;
  min-width: 0;
  min-height: 0;
  max-width: 100%;
  overflow: hidden auto;
}

.pictionary-choosing__title {
  font-size: var(--lui-text-medium);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-align: center;
  text-transform: uppercase;
  margin: 0;
}

.pictionary-choosing__timer {
  display: inline-block;
  margin-left: var(--spacing-2);
  white-space: nowrap;
}

.pictionary-choosing__choices {
  display: flex;
  gap: var(--spacing-3);
  flex-wrap: wrap;
  justify-content: center;
}

.pictionary-choosing__choice-btn {
  min-width: 180px;
  padding: var(--spacing-4, 1.5rem);
  border: 4px solid #111;
  border-radius: 1.25rem;
  font-size: var(--lui-text-medium);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  cursor: pointer;
  box-shadow: 5px 5px 0 #111;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  transition:
    transform 0.1s ease,
    box-shadow 0.1s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-2);
}

.pictionary-choosing__choice-word {
  display: block;
}

.pictionary-choosing__choice-def {
  display: block;
  font-size: var(--lui-text-tiny);
  text-transform: none;
  letter-spacing: 0;
  line-height: 1.3;
  max-width: 16ch;
  text-align: center;
}

.pictionary-choosing__choice-btn--0 {
  background: var(--pic-pink);
  transform: rotate(-2deg);
}

.pictionary-choosing__choice-btn--1 {
  background: var(--pic-blue);
  transform: rotate(1.5deg);
}

.pictionary-choosing__choice-btn--2 {
  background: var(--pic-yellow);
  transform: rotate(-1deg);
}

.pictionary-choosing__choice-btn:hover {
  transform: translate(-2px, -2px) rotate(0deg);
  box-shadow: 7px 7px 0 #111;
}

.pictionary-choosing__choice-btn--ghost {
  background: #fff;
  color: #bbb;
  cursor: default;
  box-shadow: 3px 3px 0 rgb(0, 0, 0, 0.15);
}

/* The chat takes the lower part of a phone, so the three words share what is left. */
@media (width <= 720px) {
  .pictionary-choosing,
  .pictionary-choosing__choices {
    gap: var(--spacing-2);
  }

  .pictionary-choosing__choice-btn {
    width: calc(100% - var(--spacing-4, 1.5rem));
    padding: var(--spacing-2);
    gap: var(--spacing-1);
  }

  .pictionary-choosing__choice-def {
    max-width: none;
  }
}
</style>
