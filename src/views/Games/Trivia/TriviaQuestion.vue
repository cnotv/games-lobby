<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import { LobbyUIButton, LobbyUIKeyPill } from '@/components/LobbyUI'
import '@/assets/styles/lobby-ui.scss'
import type { TriviaPublicQuestion } from './types'

const props = defineProps<{
  question: TriviaPublicQuestion
  number: number
  total: number
  timeLeft: number
  durationSeconds: number
  myPick: number
  removedOptions: number[]
  answeredCount: number
  playerCount: number
  streak: number
  lives: number | null
  canUseHint: boolean
}>()

const emit = defineEmits<{
  answer: [optionIndex: number]
  hint: []
}>()

const timeRatio = computed(() =>
  props.durationSeconds > 0 ? Math.min(1, Math.max(0, props.timeLeft / props.durationSeconds)) : 0
)
const progressLabel = computed(() =>
  props.lives === null ? `Question ${props.number} / ${props.total}` : `Question ${props.number}`
)

const isDisabled = (index: number): boolean =>
  props.myPick >= 0 || props.removedOptions.includes(index)

const choose = (index: number): void => {
  if (!isDisabled(index)) emit('answer', index)
}

const handleKey = (event: KeyboardEvent): void => {
  const index = Number(event.key) - 1
  if (index >= 0 && index < props.question.options.length) choose(index)
}

onMounted(() => window.addEventListener('keydown', handleKey))
onUnmounted(() => window.removeEventListener('keydown', handleKey))
</script>

<template>
  <section class="trivia-question lui-slide-in">
    <header class="trivia-question__top">
      <span>{{ progressLabel }}</span>
      <span v-if="lives !== null">Lives {{ lives }}</span>
      <span v-if="streak > 1">Streak x{{ streak }}</span>
    </header>

    <div class="trivia-question__timer" role="progressbar" :aria-valuenow="timeLeft">
      <div class="trivia-question__timer-fill" :style="{ width: `${timeRatio * 100}%` }" />
    </div>

    <h2 class="trivia-question__text">{{ question.question }}</h2>

    <ul class="trivia-question__options">
      <li v-for="(option, index) in question.options" :key="option">
        <button
          class="trivia-question__option"
          :class="{
            'trivia-question__option--picked': myPick === index,
            'trivia-question__option--removed': removedOptions.includes(index)
          }"
          type="button"
          :disabled="isDisabled(index)"
          @click="choose(index)"
        >
          <LobbyUIKeyPill :keyboard="[String(index + 1)]" />
          <span>{{ option }}</span>
        </button>
      </li>
    </ul>

    <footer class="trivia-question__bottom">
      <LobbyUIButton v-if="canUseHint" variant="ghost" size="sm" @click="emit('hint')">
        50/50
      </LobbyUIButton>
      <span v-if="myPick >= 0" class="trivia-question__waiting">
        Answered, {{ answeredCount }} of {{ playerCount }} in
      </span>
    </footer>
  </section>
</template>

<style scoped>
.trivia-question {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  width: min(100%, 40rem);
  padding: var(--spacing-3);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
}

.trivia-question__top {
  display: flex;
  justify-content: space-between;
  gap: var(--spacing-3);
  font-size: var(--lui-text-small);
}

.trivia-question__timer {
  height: 0.5rem;
  background: var(--lui-stroke-faint);
  border-radius: 1rem;
  overflow: hidden;
}

.trivia-question__timer-fill {
  height: 100%;
  background: var(--lui-text-color);
  transition: width 0.25s linear;
}

.trivia-question__text {
  margin: 0;
  font-size: var(--lui-text-medium);
  font-weight: 400;
  text-transform: none;
}

.trivia-question__options {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.trivia-question__option {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  width: 100%;
  padding: var(--spacing-2) var(--spacing-3);
  border: 3px solid var(--lui-stroke);
  border-radius: var(--lui-radius-sketch);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: var(--lui-text-small);
  text-shadow: inherit;
  text-align: left;
  text-transform: inherit;
  cursor: pointer;
}

.trivia-question__option:hover:not(:disabled),
.trivia-question__option:focus-visible {
  border-color: var(--lui-focus-color);
  outline: none;
}

.trivia-question__option--picked {
  border-color: var(--lui-focus-color);
}

.trivia-question__option--removed {
  opacity: 0.3;
}

.trivia-question__option:disabled {
  cursor: default;
}

.trivia-question__bottom {
  display: flex;
  align-items: center;
  gap: var(--spacing-3);
  min-height: 2.5rem;
  font-size: var(--lui-text-tiny);
}
</style>
