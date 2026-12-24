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
      <LobbyUIIconButton
        class="avatar-editor__step"
        size="sm"
        :aria-label="`Previous ${part.name}`"
        @click="part.change(-1)"
      >
        <ChevronLeft class="avatar-editor__arrow" />
      </LobbyUIIconButton>
      <LobbyUIIconButton
        class="avatar-editor__step"
        size="sm"
        :aria-label="`Next ${part.name}`"
        @click="part.change(1)"
      >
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
  grid-template-rows: 38fr 32fr 28fr 28fr;
  width: 12.5rem;
  max-width: 100%;
  height: 9.5rem;
  margin: var(--spacing-2) auto;
}

.avatar-editor__face {
  position: absolute;
  inset: 0;
  height: 100%;
  margin: 0 auto;
}

.avatar-editor__part {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  pointer-events: none;
}

/* As tall as its row and wider than the arrow, to be easy to hit with a thumb. */
.avatar-editor__part .avatar-editor__step {
  width: 2.5rem;
  height: 100%;
  pointer-events: auto;
}

.avatar-editor__arrow {
  width: 1.25rem;
  height: 1.25rem;
  filter: var(--lui-icon-shadow);
}
</style>
