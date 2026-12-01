<script setup lang="ts">
import { ref } from 'vue'
import { Upload, Download } from 'lucide-vue-next'
import { LobbyUIButton } from '@/components/LobbyUI'
import { useControlsMapperStore } from '@/stores/controlsMapper'

const props = defineProps<{ gameId?: string }>()

const store = useControlsMapperStore(props.gameId)

const fileInput = ref<HTMLInputElement | null>(null)
const error = ref('')

const dateName = (): string => new Date().toLocaleString()

const fileStamp = (): string => new Date().toISOString().replace(/[.:]/g, '-')

const downloadConfig = () => {
  const json = store.exportCurrent(dateName())
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `controls-config-${fileStamp()}.json`
  link.click()
  URL.revokeObjectURL(url)
}

const importConfig = async (event: Event) => {
  error.value = ''
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    store.importPreset(await file.text())
  } catch {
    error.value = 'Invalid config file'
  } finally {
    if (fileInput.value) fileInput.value.value = ''
  }
}
</script>

<template>
  <div class="mapper-footer" data-lui-row>
    <LobbyUIButton
      variant="ghost"
      size="sm"
      title="Import a config file"
      @click="fileInput?.click()"
    >
      <Upload class="mapper-footer__icon" />
      Import
    </LobbyUIButton>
    <LobbyUIButton
      variant="ghost"
      size="sm"
      title="Download the current config"
      @click="downloadConfig"
    >
      <Download class="mapper-footer__icon" />
      Download
    </LobbyUIButton>
    <LobbyUIButton variant="ghost" size="sm" @click="store.resetToDefaults()">Reset</LobbyUIButton>

    <p v-if="error" class="mapper-footer__error">{{ error }}</p>

    <input
      ref="fileInput"
      type="file"
      accept="application/json"
      class="mapper-footer__file"
      @change="importConfig"
    />
  </div>
</template>

<style scoped>
.mapper-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--spacing-2);
}

.mapper-footer__icon {
  width: 1.2em;
  height: 1.2em;
  transform: translateY(0.12em);
  filter: drop-shadow(2px 2px 0 #000);
}

.mapper-footer__error {
  margin: 0;
  font-family: var(--lui-font);
  font-size: var(--lui-text-small);
  color: var(--lui-focus-color);
  text-shadow: var(--lui-text-shadow);
}

.mapper-footer__file {
  display: none;
}
</style>
