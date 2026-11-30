<script setup lang="ts">
import { computed, ref } from 'vue'
import { LobbyUIButton } from '@/components/LobbyUI'
import { useRhythmGameStore } from '@/stores/rhythmGame'
import { BASS_STRING_NAMES, LANE_COLORS, LANES, type RgLane } from './config'
import { useBassMidiController } from './useBassMidiController'

const store = useRhythmGameStore()
const heldLane = ref<RgLane | null>(null)

const bass = useBassMidiController({
  get instrument() {
    return store.instrument
  },
  onPress: (lane) => {
    heldLane.value = lane
  },
  onRelease: (lane) => {
    if (heldLane.value === lane) heldLane.value = null
  }
})

const buttonLabel = computed(() =>
  bass.status.value === 'connected'
    ? 'Bass on'
    : bass.status.value === 'starting'
      ? 'Starting'
      : bass.status.value === 'denied'
        ? 'Bass blocked'
        : 'Test bass'
)
const lastLane = computed(() => bass.lastPlayedNote.value?.lane ?? null)
</script>

<template>
  <div class="rg-bass-test" data-lui-row>
    <LobbyUIButton
      variant="ghost"
      size="sm"
      :disabled="bass.status.value !== 'idle'"
      @click="bass.start()"
    >
      {{ buttonLabel }}
    </LobbyUIButton>
    <div class="rg-bass-test__lanes">
      <span
        v-for="lane in LANES"
        :key="lane"
        class="rg-bass-test__lane"
        :class="{ 'rg-bass-test__lane--last': lastLane === lane - 1 }"
        :style="{ '--lane-color': LANE_COLORS[lane - 1] }"
      >
        {{ BASS_STRING_NAMES[lane - 1] }}
      </span>
    </div>
    <span class="rg-bass-test__note">{{ bass.lastPlayedNote.value?.label ?? 'Play a note' }}</span>
  </div>
</template>

<style scoped>
.rg-bass-test {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-3);
  font-family: var(--lui-font);
  color: var(--lui-text-color);
  text-shadow: var(--lui-text-shadow);
}

.rg-bass-test__lanes {
  display: flex;
  gap: var(--spacing-2);
}

.rg-bass-test__lane {
  min-width: 2.5rem;
  padding: var(--spacing-1) var(--spacing-2);
  border: 3px solid var(--lane-color);
  border-radius: var(--lui-radius-sketch-small);
  font-size: var(--lui-text-small);
  text-align: center;
  opacity: 0.45;
}

.rg-bass-test__lane--last {
  opacity: 1;
  background: var(--lane-color);
}

.rg-bass-test__note {
  min-width: 6rem;
  font-size: var(--lui-text-small);
  text-transform: uppercase;
}
</style>
