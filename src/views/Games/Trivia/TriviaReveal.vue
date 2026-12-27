<script setup lang="ts">
import type { TriviaReveal } from '@/stores/trivia'
import '@/assets/styles/lobby-ui.scss'
import type { TriviaPublicQuestion } from './types'

defineProps<{
  question: TriviaPublicQuestion
  reveal: TriviaReveal
  myPick: number
  myPoints: number
  isEliminated: boolean
}>()
</script>

<template>
  <section class="trivia-reveal lui-slide-in">
    <h2 class="trivia-reveal__text">{{ question.question }}</h2>

    <ul class="trivia-reveal__options">
      <li
        v-for="(option, index) in question.options"
        :key="option"
        class="trivia-reveal__option"
        :class="{
          'trivia-reveal__option--right': index === reveal.correctIndex,
          'trivia-reveal__option--wrong': index === myPick && index !== reveal.correctIndex,
          'trivia-reveal__option--dim': index !== reveal.correctIndex && index !== myPick
        }"
      >
        {{ option }}
      </li>
    </ul>

    <p v-if="isEliminated" class="trivia-reveal__result">You are out</p>
    <p v-else-if="myPoints > 0" class="trivia-reveal__result">+{{ myPoints }}</p>
    <p v-else class="trivia-reveal__result">
      {{ myPick < 0 ? 'Out of time' : 'Not this time' }}
    </p>
  </section>
</template>

<style scoped>
.trivia-reveal {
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

.trivia-reveal__text {
  margin: 0;
  font-size: var(--lui-text-medium);
  font-weight: 400;
  text-transform: none;
}

.trivia-reveal__options {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.trivia-reveal__option {
  padding: var(--spacing-2) var(--spacing-3);
  border: 3px solid var(--lui-stroke);
  border-radius: var(--lui-radius-sketch);
  font-size: var(--lui-text-small);
}

.trivia-reveal__option--right {
  border-color: var(--lui-answer-right);
  color: var(--lui-answer-right);
}

.trivia-reveal__option--wrong {
  border-color: var(--lui-answer-wrong);
  color: var(--lui-answer-wrong);
}

.trivia-reveal__option--dim {
  opacity: 0.45;
}

.trivia-reveal__result {
  margin: 0;
  font-size: var(--lui-text-medium);
}
</style>
