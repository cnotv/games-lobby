<script setup lang="ts">
import { useLobbyStore } from '@/stores/lobby'
import AvatarFace from './AvatarFace.vue'

// A peer has one id in the lobby and in every game room, and the lobby session outlives each
// game, so the face is looked up here rather than carried by every game's own player entries.
defineProps<{ playerId: string; color: string; label?: string }>()

const lobby = useLobbyStore()
</script>

<template>
  <AvatarFace :avatar="lobby.players[playerId]?.avatar" :color="color" :label="label" />
</template>
