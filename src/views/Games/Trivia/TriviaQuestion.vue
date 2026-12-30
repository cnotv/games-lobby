<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { LobbyUIButton, LobbyUIFocusHint, LobbyUIKeyPill } from '@/components/LobbyUI'
import { useMenuFocus } from '@/composables/useMenuFocus'
import '@/assets/styles/lobby-ui.scss'
import { ANSWER_KEYS } from './constants'
import type { DealtQuestion, TriviaAnswerResult, TriviaReveal } from './types'

const props = defineProps<{
  question: DealtQuestion
  questionNumber: number
  totalQuestions: number
  /** null when there is no time limit, so no bar is shown. */
  timeRatio: number | null
  reveal: TriviaReveal | null
  selectedIndex: number | null
  hiddenOptions: number[]
  canUseHint: boolean
  lives: number | null
  score: number
  localPlayerId: string
}>()

const emit = defineEmits<{ answer: [index: number]; hint: [] }>()

const myResult = computed(
  (): TriviaAnswerResult | undefined => props.reveal?.results[props.localPlayerId]
)

const answerState = (index: number): 'right' | 'wrong' | 'dim' | 'hidden' | null => {
  if (props.hiddenOptions.includes(index)) return 'hidden'
  if (!props.reveal) return null
  if (index === props.reveal.correctIndex) return 'right'
  return index === props.selectedIndex ? 'wrong' : 'dim'
}

const isLocked = computed(() => props.reveal !== null || props.selectedIndex !== null)

// The buttons stay enabled once answered: a disabled one is dimmed whole, which would grey the right answer too.
const chooseAnswer = (index: number): void => {
  if (!isLocked.value && !props.hiddenOptions.includes(index)) emit('answer', index)
}

const handleKey = (event: KeyboardEvent): void => {
  const index = ANSWER_KEYS.indexOf(event.key)
  if (index >= 0) chooseAnswer(index)
}

const panelReference = ref<HTMLElement | null>(null)
const { focusedHint, inputSource, clearFocus } = useMenuFocus(panelReference)

// A focused answer shows a ring nobody chose, most visibly on a phone, so each question starts
// with none; the first joypad or key press then lands on the first answer.
watch(() => props.question.index, clearFocus)

onMounted(() => {
  clearFocus()
  window.addEventListener('keydown', handleKey)
})
onUnmounted(() => window.removeEventListener('keydown', handleKey))
</script>

<template>
  <section ref="panelReference" class="trivia-question">
    <header class="trivia-question__status lui-slide-in">
      <span>{{ questionNumber }} / {{ totalQuestions || '∞' }}</span>
      <span v-if="lives !== null">Lives {{ lives }}</span>
      <span>{{ score }} pts</span>
    </header>

    <div
      v-if="timeRatio !== null"
      class="trivia-question__timer"
      role="progressbar"
      aria-label="Time left"
    >
      <div class="trivia-question__timer-fill" :style="{ width: `${timeRatio * 100}%` }" />
    </div>

    <h2 class="trivia-question__text lui-slide-in lui-slide-in--2">{{ question.question }}</h2>

    <ul class="trivia-question__answers lui-slide-in lui-slide-in--3">
      <li v-for="(option, index) in question.options" :key="option" data-lui-row>
        <LobbyUIButton
          class="trivia-question__answer"
          variant="ghost"
          size="lg"
          :disabled="answerState(index) === 'hidden'"
          @click="chooseAnswer(index)"
        >
          <span
            class="trivia-question__answer-text"
            :class="answerState(index) && `trivia-question__answer-text--${answerState(index)}`"
          >
            <LobbyUIKeyPill :keyboard="[ANSWER_KEYS[index]]" />
            <svg
              v-if="answerState(index) === 'right' || answerState(index) === 'wrong'"
              class="trivia-question__mark"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                :d="answerState(index) === 'right' ? 'M4 12.5l5 5L20 6' : 'M5 5l14 14M19 5L5 19'"
              />
            </svg>
            {{ option }}
          </span>
        </LobbyUIButton>
      </li>
    </ul>

    <footer class="trivia-question__feedback" data-lui-row>
      <p
        v-if="myResult?.correct || (myResult && selectedIndex === null)"
        class="trivia-question__points lui-slide-in"
      >
        {{ myResult.correct ? `+${myResult.points}` : 'Too slow' }}
      </p>
      <LobbyUIButton
        v-else-if="canUseHint && !myResult"
        variant="ghost"
        size="sm"
        @click="emit('hint')"
      >
        50/50
      </LobbyUIButton>
    </footer>
    <LobbyUIFocusHint :hint="focusedHint" :visible="inputSource === 'gamepad'" />
  </section>
</template>

<style scoped>
.trivia-question {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
  width: min(100%, 52rem);
  margin-block: auto;
  padding: var(--spacing-4);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
}

/* A shadow in em units is worked out where it is declared and inherited as pixels, so each text
   sets it at its own font size instead of taking the container's. */
.trivia-question__status {
  text-shadow: var(--lui-text-shadow);
  display: flex;
  justify-content: space-between;
  font-size: var(--lui-text-medium);
  text-transform: uppercase;
  font-variant-numeric: tabular-nums;
}

.trivia-question__timer {
  height: var(--spacing-2);
  border-radius: var(--lui-radius-sketch-small);
  background: var(--lui-stroke-faint);
  overflow: hidden;
}

.trivia-question__timer-fill {
  height: 100%;
  background: var(--lui-focus-color);
  transition: width 0.1s linear;
}

.trivia-question__text {
  margin: 0;
  font-size: var(--lui-text-important);
  font-weight: normal;
  text-align: center;
  text-shadow: var(--lui-text-shadow);
}

.trivia-question__answers {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--spacing-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.trivia-question__answers li {
  display: flex;
}

.trivia-question__answer {
  flex: 1;
  padding: 0;
}

.trivia-question__answer-text {
  display: inline-flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-2);

  /* The tick is 1.6em tall, so the row is held that tall before it shows. */
  min-height: 1.6em;
  padding: var(--spacing-2) var(--spacing-3);
  border: 0.25rem solid transparent;

  /* Fills the button and shares its corners, so the focus outline hugs the answer. */
  border-radius: inherit;
  font-size: var(--lui-text-medium);

  /* The outline offsets are em based, so they are worked out again at this size. */
  text-shadow: var(--lui-text-shadow);
  transition:
    background 0.2s,
    opacity 0.2s;
}

/* Filled and ringed, so the right answer reads at a glance and not by its colour alone. */
.trivia-question__answer-text--right {
  border-color: var(--lui-text-color);
  background: color-mix(in srgb, var(--lui-answer-right) 55%, transparent);
  animation: trivia-right-pop 0.5s ease-out;
}

.trivia-question__answer-text--wrong {
  border-color: var(--lui-answer-wrong);
  background: color-mix(in srgb, var(--lui-answer-wrong) 40%, transparent);
}

.trivia-question__mark {
  width: 1.2em;
  height: 1.2em;
  fill: none;
  stroke: var(--lui-text-color);
  stroke-width: 3.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: var(--lui-icon-shadow);
}

@keyframes trivia-right-pop {
  0% {
    transform: scale(1);
  }

  40% {
    transform: scale(1.08);
  }

  100% {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .trivia-question__answer-text--right {
    animation: none;
  }
}

.trivia-question__answer-text--dim,
.trivia-question__answer-text--hidden {
  opacity: 0.3;
}

.trivia-question__points {
  margin: 0;
  line-height: inherit;
  color: var(--lui-focus-color);
  font-variant-numeric: tabular-nums;
  text-shadow: var(--lui-text-shadow);
}

/* One line tall whether it holds the points, the hint or nothing, so the centred question never shifts. */
.trivia-question__feedback {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 1lh;
  font-size: var(--lui-text-important);
}

@media (width <= 40rem) {
  .trivia-question__answers {
    grid-template-columns: 1fr;
  }
}
</style>
