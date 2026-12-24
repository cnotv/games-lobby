<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import LobbyUIIconButton from '@/components/LobbyUI/LobbyUIIconButton.vue'
import { AVATAR_EYES, AVATAR_HAIRS, AVATAR_MOUTHS } from '@/config/avatar'
import type { AvatarConfig } from '@/types/avatar'
import { PLAYER_COLORS } from '@/utils/playerProfile'
import AvatarFace from './AvatarFace.vue'
import { cycleOption } from './avatarConfig'

const props = defineProps<{ avatar: AvatarConfig; color: string }>()
const emit = defineEmits<{
  'update:avatar': [value: AvatarConfig]
  'update:color': [value: string]
}>()

type Step = 1 | -1

// Top to bottom as they sit on the figure, so each pair of arrows is level with its part.
const parts: { name: string; change: (step: Step) => void }[] = [
  {
    name: 'hair',
    change: (step) =>
      emit('update:avatar', {
        ...props.avatar,
        hair: cycleOption(AVATAR_HAIRS, props.avatar.hair, step)
      })
  },
  {
    name: 'eyes',
    change: (step) =>
      emit('update:avatar', {
        ...props.avatar,
        eyes: cycleOption(AVATAR_EYES, props.avatar.eyes, step)
      })
  },
  {
    name: 'mouth',
    change: (step) =>
      emit('update:avatar', {
        ...props.avatar,
        mouth: cycleOption(AVATAR_MOUTHS, props.avatar.mouth, step)
      })
  },
  {
    name: 'color',
    change: (step) => emit('update:color', cycleOption(PLAYER_COLORS, props.color, step))
  }
]
</script>

<template>
  <div class="avatar-editor">
    <AvatarFace class="avatar-editor__face" :avatar="avatar" :color="color" label="Your avatar" />
    <!-- Both row markers: the lobby and the game wizard each move a gamepad by their own. -->
    <div
      v-for="part in parts"
      :key="part.name"
      class="avatar-editor__part"
      data-nav-row
      data-lui-row
    >
      <LobbyUIIconButton size="sm" :aria-label="`Previous ${part.name}`" @click="part.change(-1)">
        <ChevronLeft class="avatar-editor__arrow" />
      </LobbyUIIconButton>
      <LobbyUIIconButton size="sm" :aria-label="`Next ${part.name}`" @click="part.change(1)">
        <ChevronRight class="avatar-editor__arrow" />
      </LobbyUIIconButton>
    </div>
  </div>
</template>

<style scoped>
.avatar-editor {
  position: relative;
  display: grid;

  /* In the units of the face drawing: down to the brow, the eyes, the mouth, then the chin. */
  grid-template-rows: 44fr 40fr 24fr 24fr;
  width: 14rem;
  max-width: 100%;
  height: 13rem;
  margin: var(--spacing-2) auto;
  font-size: var(--lui-text-small);
}

.avatar-editor__face {
  position: absolute;
  inset: 0;
  height: 95.5%;
  margin: 0 auto;
}

.avatar-editor__part {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
}

.avatar-editor__part > * {
  pointer-events: auto;
}

.avatar-editor__arrow {
  filter: var(--lui-icon-shadow);
}
</style>
