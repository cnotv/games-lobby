<script setup lang="ts">
import { computed, onMounted, ref, type ComponentPublicInstance } from 'vue'
import { LobbyUIButton, LobbyUIFocusHint } from '@/components/LobbyUI'
import { useDialogFocusTrap } from '@/composables/useDialogFocusTrap'
import '@/assets/styles/lobby-ui.scss'
import { ATTRIBUTION } from './constants'
import type { TriviaPlayer } from './types'

const props = defineProps<{
  ranking: TriviaPlayer[]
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
const fastestSeconds = computed(() =>
  me.value?.fastestAnswerMs == null ? '-' : `${(me.value.fastestAnswerMs / 1000).toFixed(1)}s`
)

onMounted(() => (playAgainReference.value?.$el as HTMLElement | undefined)?.focus())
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
  min-width: min(100%, 22rem);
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
  font-size: var(--lui-text-medium);
  font-weight: normal;
  color: var(--lui-focus-color);
}

.trivia-summary__ranking {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--lui-text-small);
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
  font-size: var(--lui-text-small);
  text-align: center;
  text-transform: uppercase;
}

.trivia-summary__stats dt {
  font-size: var(--lui-text-tiny);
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
  font-size: var(--lui-text-micro);
}
</style>
