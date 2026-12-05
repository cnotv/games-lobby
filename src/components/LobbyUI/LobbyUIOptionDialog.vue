<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useMenuNavigation } from '@/composables/useMenuNavigation'
import { useDialogFocusTrap } from '@/composables/useDialogFocusTrap'
import LobbyUIButton from './LobbyUIButton.vue'
import LobbyUIFocusHint from './LobbyUIFocusHint.vue'
import type { LobbyConfigSelectOption } from '@/types/lobbyWizard'

const MIN_COLUMN_WIDTH = 320
const MAX_COLUMNS = 3

const props = defineProps<{
  modelValue: string | number
  options: LobbyConfigSelectOption[]
  label: string
}>()

const emit = defineEmits<{
  pick: [value: string | number]
  close: []
}>()

const dialogReference = ref<HTMLElement | null>(null)
const { focusedHint, inputSource } = useDialogFocusTrap(dialogReference)

// Rows are built here rather than left to CSS wrapping, so up and down on a keyboard or
// gamepad move between the lines the player sees.
const countColumns = (): number =>
  Math.min(MAX_COLUMNS, Math.max(1, Math.floor(window.innerWidth / MIN_COLUMN_WIDTH)))
const columnCount = ref(countColumns())
const onResize = (): void => {
  columnCount.value = countColumns()
}
const rows = computed(() =>
  Array.from({ length: Math.ceil(props.options.length / columnCount.value) }, (_, row) =>
    props.options.slice(row * columnCount.value, (row + 1) * columnCount.value)
  )
)

onMounted(async () => {
  window.addEventListener('resize', onResize)
  await nextTick()
  dialogReference.value?.querySelector<HTMLElement>('[aria-current="true"]')?.focus()
})
onUnmounted(() => window.removeEventListener('resize', onResize))

useMenuNavigation(
  (action) => {
    if (action === 'cancel') emit('close')
  },
  undefined,
  { modal: true }
)
</script>

<template>
  <div class="lui-option-dialog" @click.self="emit('close')">
    <div
      ref="dialogReference"
      class="lui-option-dialog__content lui-panel lui-case lui-slide-in"
      role="dialog"
      aria-modal="true"
      :aria-label="label"
    >
      <p class="lui-option-dialog__title">{{ label }}</p>
      <div class="lui-option-dialog__list">
        <div
          v-for="row in rows"
          :key="row[0].value"
          class="lui-option-dialog__row"
          :style="{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }"
          data-lui-row
        >
          <LobbyUIButton
            v-for="option in row"
            :key="option.value"
            class="lui-option-dialog__option"
            :class="{ 'lui-option-dialog__option--picked': option.value === modelValue }"
            variant="ghost"
            size="sm"
            :aria-current="option.value === modelValue"
            @click="emit('pick', option.value)"
          >
            {{ option.label }}
          </LobbyUIButton>
        </div>
      </div>
      <div class="lui-option-dialog__actions" data-lui-row>
        <LobbyUIButton variant="ghost" size="sm" @click="emit('close')">Close</LobbyUIButton>
      </div>
    </div>
    <LobbyUIFocusHint :hint="focusedHint" :visible="inputSource === 'gamepad'" />
  </div>
</template>

<style scoped>
.lui-option-dialog {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay, 200);
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--lui-backdrop-tint);
  backdrop-filter: blur(var(--lui-backdrop-blur));
}

.lui-option-dialog__content {
  display: flex;
  flex-direction: column;
  width: min(72rem, 94vw);
  max-height: 90vh;
}

.lui-option-dialog__title {
  margin: 0;
  font-family: var(--lui-font);
  font-size: var(--lui-text-medium);
  font-weight: var(--lui-weight);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
  text-transform: uppercase;
  text-align: center;
}

.lui-option-dialog__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  min-height: 0;
  padding: var(--spacing-2);
  overflow-y: auto;
}

.lui-option-dialog__row {
  display: grid;
  gap: var(--spacing-2);
}

.lui-option-dialog__option {
  min-width: 0;
  overflow-wrap: anywhere;
}

.lui-option-dialog__option.lui-option-dialog__option--picked::before {
  border-color: var(--lui-chip);
  background: var(--lui-chip);
}

.lui-option-dialog__actions {
  display: flex;
  justify-content: center;
}
</style>
