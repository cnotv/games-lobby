<script setup lang="ts">
import { computed } from 'vue'
import { ChevronUp, ChevronDown } from 'lucide-vue-next'
import LobbyUIPrivateToggle from './LobbyUIPrivateToggle.vue'
import LobbyUIOptionSlider from './LobbyUIOptionSlider.vue'
import type { LobbyConfigField, LobbyConfigValue } from '@/types/lobbyWizard'

const props = withDefaults(defineProps<{ field: LobbyConfigField; size?: 'sm' | 'md' }>(), {
  size: 'md'
})

const emit = defineEmits<{
  change: [key: string, value: LobbyConfigValue]
}>()

const onInput = (event: Event): void => {
  emit('change', props.field.key, Number((event.target as HTMLInputElement).value))
}

const canGoPrevious = computed(
  () =>
    props.field.type === 'number' &&
    (props.field.min === undefined || props.field.value > props.field.min)
)

const canGoNext = computed(
  () =>
    props.field.type === 'number' &&
    (props.field.max === undefined || props.field.value < props.field.max)
)

const showArrows = computed(() => canGoPrevious.value || canGoNext.value)
</script>

<template>
  <div class="lui-field" :class="`lui-field--${size}`">
    <LobbyUIPrivateToggle
      v-if="field.type === 'checkbox'"
      :model-value="field.value"
      :label="field.label"
      @update:model-value="emit('change', field.key, $event)"
    />
    <LobbyUIOptionSlider
      v-else-if="field.type === 'select'"
      :model-value="field.value"
      :options="field.options"
      :label="field.label"
      :size="size"
      :as-text="field.asText"
      :show-all="field.showAll"
      @update:model-value="emit('change', field.key, $event)"
    />
    <input
      v-else
      class="lui-field__control lui-field__control--number"
      type="number"
      :aria-label="field.label"
      :value="field.value"
      :min="field.min"
      :max="field.max"
      :step="field.step"
      @input="onInput"
    />

    <span v-if="showArrows" class="lui-field__arrows" aria-hidden="true">
      <ChevronUp v-if="canGoPrevious" class="lui-field__arrow" />
      <ChevronDown v-if="canGoNext" class="lui-field__arrow" />
    </span>
  </div>
</template>

<style scoped>
.lui-field {
  display: flex;
  align-items: center;
  gap: var(--spacing-1);
  max-width: 100%;
  min-width: 0;
}

.lui-field__arrows {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.lui-field__arrow {
  width: 1.1em;
  height: 1.1em;
  pointer-events: none;
  opacity: 0.7;
  filter: var(--lui-icon-shadow);
}

/* A dark screen strip, like every other value in the kit. */
.lui-field__control {
  padding-block: calc(var(--spacing-2) + 0.06em) calc(var(--spacing-2) - 0.06em);
  padding-inline: var(--spacing-4);
  border: 0;
  border-radius: var(--lui-radius-large);
  background: var(--lui-screen);
  color: var(--lui-amber);
  font-family: var(--lui-font);
  font-weight: var(--lui-weight);
  font-size: var(--lui-text-medium);
  outline: none;
  appearance: none;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
  flex: 0 1 auto;
  cursor: pointer;
}

.lui-field--sm .lui-field__control {
  padding-block: calc(var(--spacing-1) + 0.06em) calc(var(--spacing-1) - 0.06em);
  padding-inline: var(--spacing-2);
  font-size: var(--lui-text-small);
}

.lui-field__control--number {
  width: 6.5rem;
}

.lui-field__control:focus,
.lui-field__control:focus-visible {
  outline: var(--lui-focus-ring-width) solid var(--lui-focus-ring);
  outline-offset: 2px;
}
</style>
