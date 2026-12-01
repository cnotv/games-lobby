import type { StrudelBassTabUi } from '@webgamekit/strudel-editor'
import BassTabButton from './BassTabButton.vue'
import BassTabCheckbox from './BassTabCheckbox.vue'
import BassTabIconButton from './BassTabIconButton.vue'
import BassTabSelect from './BassTabSelect.vue'
import BassTabSlider from './BassTabSlider.vue'

/** The Bass tab's controls, drawn with the LobbyUI kit instead of the editor's own. */
export const BASS_TAB_UI: StrudelBassTabUi = {
  Button: BassTabButton,
  IconButton: BassTabIconButton,
  Select: BassTabSelect,
  Slider: BassTabSlider,
  Checkbox: BassTabCheckbox
}
