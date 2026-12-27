<script setup lang="ts">
import { computed, onMounted, ref, type ComponentPublicInstance } from 'vue'
import { LobbyUIButton, LobbyUIFocusHint } from '@/components/LobbyUI'
import { useDialogFocusTrap } from '@/composables/useDialogFocusTrap'
import '@/assets/styles/lobby-ui.scss'
import { ATTRIBUTION } from './constants'
import type { TriviaPlayer, TriviaRecapEntry } from './types'

const props = defineProps<{
  ranking: TriviaPlayer[]
  recap: TriviaRecapEntry[]
  localPlayerId: string
}>()

const emit = defineEmits<{ restart: []; leave: [] }>()

const dialogReference = ref<HTMLElement | null>(null)
const playAgainReference = ref<ComponentPublicInstance | null>(null)
const { focusedHint, inputSource } = useDialogFocusTrap(dialogReference)

const me = computed(() => props.ranking.find((player) => player.id === props.localPlayerId))
const accuracy = computed(() =>
  me.value && me.value.answeredCount > 0
    ? Math.round((me.value.correctCount / me.value.answeredCount) * 100)
    : 0
)
const recapRows = computed(() =>
  props.recap.map((entry) => {
    const chosenIndex = entry.results[props.localPlayerId]?.chosenIndex ?? null
    return {
      question: entry.question,
      correct: chosenIndex === entry.correctIndex,
      chosen: chosenIndex === null ? null : entry.options[chosenIndex],
      answer: entry.options[entry.correctIndex]
    }
  })
)
const fastestSeconds = computed(() =>
  me.value?.fastestAnswerMs == null ? '-' : `${(me.value.fastestAnswerMs / 1000).toFixed(1)}s`
)

// The recap makes the dialog scroll, and a plain focus would jump past the results to the buttons.
onMounted(() =>
  (playAgainReference.value?.$el as HTMLElement | undefined)?.focus({ preventScroll: true })
)
</script>

<template>
  <div class="trivia-summary">
    <div ref="dialogReference" class="trivia-summary__dialog">
      <h2 class="trivia-summary__title lui-slide-in">Results</h2>

      <ol class="trivia-summary__ranking lui-slide-in lui-slide-in--2">
        <li
          v-for="(player, index) in ranking"
          :key="player.id"
          class="trivia-summary__row"
          :class="{ 'trivia-summary__row--winner': index === 0 }"
        >
          <span class="trivia-summary__rank">{{ index + 1 }}</span>
          <span class="trivia-summary__dot" :style="{ background: player.color }" />
          <span class="trivia-summary__name">{{ player.name }}</span>
          <span class="trivia-summary__score">{{ player.score }}</span>
        </li>
      </ol>

      <dl v-if="me" class="trivia-summary__stats lui-slide-in lui-slide-in--2">
        <div>
          <dt>Accuracy</dt>
          <dd>{{ accuracy }}%</dd>
        </div>
        <div>
          <dt>Best streak</dt>
          <dd>{{ me.bestStreak }}</dd>
        </div>
        <div>
          <dt>Fastest</dt>
          <dd>{{ fastestSeconds }}</dd>
        </div>
      </dl>

      <section v-if="recapRows.length" class="trivia-summary__recap lui-slide-in lui-slide-in--3">
        <h3 class="trivia-summary__recap-title">Recap</h3>
        <ol class="trivia-summary__recap-list">
          <li
            v-for="(row, index) in recapRows"
            :key="index"
            class="trivia-summary__recap-row"
            :class="`trivia-summary__recap-row--${row.correct ? 'right' : 'wrong'}`"
          >
            <svg class="trivia-summary__recap-mark" viewBox="0 0 24 24" aria-hidden="true">
              <path :d="row.correct ? 'M4 12.5l5 5L20 6' : 'M5 5l14 14M19 5L5 19'" />
            </svg>
            <div>
              <p class="trivia-summary__recap-question">{{ index + 1 }}. {{ row.question }}</p>
              <p v-if="!row.correct" class="trivia-summary__recap-pick">
                {{ row.chosen === null ? 'No answer' : `You said ${row.chosen}` }}
              </p>
              <p class="trivia-summary__recap-answer">{{ row.answer }}</p>
            </div>
          </li>
        </ol>
      </section>

      <div class="trivia-summary__actions lui-slide-in lui-slide-in--3" data-lui-row>
        <LobbyUIButton
          ref="playAgainReference"
          variant="cta"
          size="sm"
          autofocus
          @click="emit('restart')"
        >
          Play again
        </LobbyUIButton>
        <LobbyUIButton variant="ghost" size="sm" @click="emit('leave')">Lobby</LobbyUIButton>
      </div>

      <p class="trivia-summary__attribution">{{ ATTRIBUTION }}</p>
    </div>
    <LobbyUIFocusHint :hint="focusedHint" :visible="inputSource === 'gamepad'" />
  </div>
</template>

<style scoped>
.trivia-summary {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: var(--z-overlay);
  pointer-events: none;
}

.trivia-summary__dialog {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
  width: min(100%, 44rem);
  max-height: 100%;
  overflow-y: auto;
  padding: var(--spacing-4);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  pointer-events: all;
}

.trivia-summary__title {
  margin: 0;
  text-align: center;
  text-transform: uppercase;
  font-size: var(--lui-text-important);
  font-weight: normal;
  color: var(--lui-focus-color);
  text-shadow: var(--lui-text-shadow);
}

.trivia-summary__ranking {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--lui-text-medium);
}

.trivia-summary__row {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
}

.trivia-summary__row--winner span {
  color: var(--lui-focus-color);
}

.trivia-summary__rank {
  min-width: 1.5rem;
  text-align: center;
}

.trivia-summary__dot {
  width: var(--spacing-3);
  height: var(--spacing-3);
  border-radius: 50%;
}

.trivia-summary__name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trivia-summary__score {
  font-variant-numeric: tabular-nums;
}

.trivia-summary__stats {
  display: flex;
  justify-content: space-around;
  gap: var(--spacing-3);
  margin: 0;
  font-size: var(--lui-text-medium);
  text-align: center;
  text-transform: uppercase;
}

.trivia-summary__stats dt {
  font-size: var(--lui-text-small);
}

.trivia-summary__stats dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
}

.trivia-summary__actions {
  display: flex;
  justify-content: center;
  gap: var(--spacing-3);
}

.trivia-summary__attribution {
  margin: 0;
  text-align: center;
  font-size: var(--lui-text-tiny);
}

.trivia-summary__recap {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.trivia-summary__recap-title {
  margin: 0;
  text-align: center;
  text-transform: uppercase;
  font-size: var(--lui-text-medium);
  font-weight: normal;
}

.trivia-summary__recap-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.trivia-summary__recap-row {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-3);
  padding: var(--spacing-2) var(--spacing-3);
  border-radius: var(--lui-radius-sketch-small);
}

.trivia-summary__recap-row--right {
  background: color-mix(in srgb, var(--lui-answer-right) 55%, transparent);
}

.trivia-summary__recap-row--wrong {
  background: color-mix(in srgb, var(--lui-answer-wrong) 60%, transparent);
}

.trivia-summary__recap-row p {
  margin: 0;
}

.trivia-summary__recap-mark {
  flex: none;
  width: 1.6rem;
  height: 1.6rem;
  fill: none;
  stroke: var(--lui-text-color);
  stroke-width: 3.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: var(--lui-icon-shadow);
}

.trivia-summary__recap-question {
  font-size: var(--lui-text-small);
}

.trivia-summary__recap-pick {
  font-size: var(--lui-text-tiny);
  color: var(--lui-answer-wrong);
}

.trivia-summary__recap-answer {
  font-size: var(--lui-text-small);
  color: var(--lui-answer-right);
}
</style>
