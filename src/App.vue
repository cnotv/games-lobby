<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { generatedRoutes } from '@/config/router'
import SidebarNav from '@/components/panels/SidebarNav.vue'
import PanelContainer from '@/components/panels/PanelContainer.vue'
import SoundEditorOverlay from '@/components/panels/SoundEditorOverlay.vue'
import GlobalNavigation from '@/components/GlobalNavigation.vue'
import { usePanelsStore, type PanelType } from '@/stores/panels'

// The dev panels pull in three.js, Rapier and the Strudel flow editor, which would otherwise
// sit in the entry chunk that every visitor downloads before the lobby can render.
const ConfigPanel = defineAsyncComponent(() => import('@/components/panels/ConfigPanel.vue'))
const DebugPanel = defineAsyncComponent(() => import('@/components/panels/DebugPanel.vue'))
const ElementsPanel = defineAsyncComponent(() => import('@/components/panels/ElementsPanel.vue'))
const TimelinePanel = defineAsyncComponent(() => import('@/components/panels/TimelinePanel.vue'))
const SoundPanel = defineAsyncComponent(() => import('@/components/panels/SoundPanel.vue'))

const router = useRouter()
const route = useRoute()

const panelsStore = usePanelsStore()
panelsStore.initRouteSync()

// A panel mounts the first time it opens and then stays mounted, so closing it keeps its state
// and its closing animation as before.
const openedPanels = ref<Set<PanelType>>(new Set())
watch(
  () => panelsStore.activePanels,
  (activePanels) => {
    openedPanels.value = new Set([...openedPanels.value, ...activePanels])
  },
  { immediate: true }
)

onMounted(() => {
  window.addEventListener('keydown', handleKeyPress)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyPress)
})

const handleKeyPress = (event: KeyboardEvent) => {
  const { name, query } = router.currentRoute.value
  const page = typeof name === 'string' ? generatedRoutes.map((r) => r?.name).indexOf(name) : 0

  switch (event.key) {
    case 'PageDown': {
      const path = generatedRoutes[page + 1]?.path
      if (page < generatedRoutes.length - 1) router.push({ query, path })
      break
    }

    case 'PageUp': {
      const path = generatedRoutes[page - 1]?.path
      if (page > 0) router.push({ query, path })
      break
    }

    case 'Home': {
      toggleQuery('record')
      break
    }

    case 'End': {
      toggleQuery(['control', 'stats'])
      break
    }

    default:
      break
  }
}

const toggleQuery = (parameter: string | string[]) => {
  const { path, query } = router.currentRoute.value
  const params = typeof parameter === 'string' ? [parameter] : parameter
  const newQuery = params.reduce(
    (accumulator, key) => ({ ...accumulator, [key]: query[key] === 'true' ? undefined : 'true' }),
    {}
  )
  router.push({ path, query: { ...query, ...newQuery } })
}

const isRecording = computed(() => !!route.query.record)

const handleStartRecording = (durationMs: number) => {
  const fps = 30
  const totalFrames = Math.floor((durationMs / 1000) * fps)
  router.push({ query: { ...route.query, record: String(totalFrames) } })
}

const handleStopRecording = () => {
  const query = { ...route.query }
  delete query.record
  router.push({ query })
}
</script>

<template>
  <RouterView />
  <GlobalNavigation />
  <PanelContainer side="left" />
  <PanelContainer side="right" />
  <SidebarNav />
  <ConfigPanel v-if="openedPanels.has('config')" />
  <DebugPanel v-if="openedPanels.has('debug')" />
  <TimelinePanel v-if="openedPanels.has('timeline')" />
  <SoundPanel v-if="openedPanels.has('sound')" />
  <SoundEditorOverlay />
  <ElementsPanel
    v-if="openedPanels.has('elements')"
    :is-recording="isRecording"
    @start="handleStartRecording"
    @stop="handleStopRecording"
  />
</template>

<style>
body {
  background-color: var(--color-background);
}

canvas {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
  transition: top 0.2s;
}
</style>
