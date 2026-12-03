import { ref, type Ref } from 'vue'
import {
  slideRangeInput,
  useMenuNavigation,
  type MenuAction,
  type MenuSource
} from '@/composables/useMenuNavigation'
import { useGamepadHint } from '@/composables/useGamepadHint'

const FOCUSABLE_SELECTOR =
  'button:not(:disabled):not([tabindex="-1"]), input:not(:disabled), textarea:not(:disabled)'
const TEXT_INPUT_TYPES = new Set(['text', 'number', 'email', 'password'])

interface WizardFocusState {
  roots: () => (HTMLElement | null)[]
  row: Ref<number>
  col: Ref<number>
  editing: Ref<HTMLElement | null>
  updateFocusedHint: (element: HTMLElement | null) => void
}

const isTextInput = (element: Element | null): boolean =>
  element instanceof HTMLInputElement && TEXT_INPUT_TYPES.has(element.type)

const isNumberInput = (element: Element | null): element is HTMLInputElement =>
  element instanceof HTMLInputElement && element.type === 'number'

const queryRows = (roots: (HTMLElement | null)[]): HTMLElement[] =>
  roots
    .flatMap((root) => (root ? [...root.querySelectorAll<HTMLElement>('[data-lui-row]')] : []))
    .filter((row) => row.querySelectorAll(FOCUSABLE_SELECTOR).length > 0)

const queryFocusables = (row: HTMLElement): HTMLElement[] => [
  ...row.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
]

const applyFocus = (state: WizardFocusState): void => {
  const rows = queryRows(state.roots())
  const row = rows[state.row.value]
  if (!row) return
  const items = queryFocusables(row)
  const target = items[Math.min(state.col.value, items.length - 1)]
  target?.focus()
  state.updateFocusedHint(target ?? null)
}

const jumpToAutofocus = (state: WizardFocusState): void => {
  const rows = queryRows(state.roots())
  const rowIndex = rows.findIndex((row) => row.querySelector('[autofocus]'))
  if (rowIndex === -1) return
  const autofocused = rows[rowIndex].querySelector<HTMLElement>('[autofocus]')
  if (!autofocused) return
  state.row.value = rowIndex
  const items = queryFocusables(rows[rowIndex])
  state.col.value = items.indexOf(autofocused)
  autofocused.focus()
}

const commitControl = (element: HTMLElement): void => {
  element.dispatchEvent(new Event('input', { bubbles: true }))
  element.dispatchEvent(new Event('change', { bubbles: true }))
}

const bumpControl = (element: HTMLInputElement, direction: 1 | -1): void => {
  if (direction === 1) element.stepUp()
  else element.stepDown()
  commitControl(element)
}

const handleCyclableControl = (
  state: WizardFocusState,
  active: HTMLInputElement,
  action: MenuAction,
  rowCount: number
): boolean => {
  const isEditing = state.editing.value === active

  if (!isEditing) {
    if (action === 'activate') {
      state.editing.value = active
      state.updateFocusedHint(active)
      return true
    }
    return false
  }

  if (action === 'up' || action === 'down') {
    bumpControl(active, action === 'up' ? 1 : -1)
    return true
  }
  if (action === 'activate') {
    state.editing.value = null
    state.row.value = Math.min(rowCount - 1, state.row.value + 1)
    state.col.value = 0
    applyFocus(state)
    return true
  }
  return false
}

const handleRowNav = (
  state: WizardFocusState,
  action: MenuAction,
  rows: HTMLElement[],
  active: Element | null,
  source: MenuSource
): void => {
  const handlers: Partial<Record<MenuAction, () => void>> = {
    up: () => {
      state.editing.value = null
      state.row.value = Math.max(0, state.row.value - 1)
      state.col.value = 0
      applyFocus(state)
    },
    down: () => {
      state.editing.value = null
      state.row.value = Math.min(rows.length - 1, state.row.value + 1)
      state.col.value = 0
      applyFocus(state)
    },
    left: () => {
      if (!rows[state.row.value]) return
      state.col.value = Math.max(0, state.col.value - 1)
      applyFocus(state)
    },
    right: () => {
      const row = rows[state.row.value]
      if (!row) return
      state.col.value = Math.min(queryFocusables(row).length - 1, state.col.value + 1)
      applyFocus(state)
    },
    activate: () => {
      if (!(active instanceof HTMLElement) || isTextInput(active)) return
      // Native Enter already clicks a focused button; a synthetic click would
      // double-activate (the second native click hits the next autofocus).
      if (source === 'keyboard' && active instanceof HTMLButtonElement) return
      active.click()
    },
    cancel: () => (active as HTMLElement | null)?.blur?.()
  }
  handlers[action]?.()
}

const runWizardAction = (state: WizardFocusState, action: MenuAction, source: MenuSource): void => {
  const rows = queryRows(state.roots())
  if (!rows.length) return
  const active = document.activeElement
  if (isTextInput(active) && (action === 'left' || action === 'right')) return
  if (slideRangeInput(active, action)) {
    state.updateFocusedHint(active as HTMLElement)
    return
  }
  if (isNumberInput(active) && handleCyclableControl(state, active, action, rows.length)) return
  handleRowNav(state, action, rows, active, source)
}

/**
 * Roving keyboard/gamepad focus for the lobby wizard: up/down move between
 * `[data-lui-row]` rows, left/right between controls in a row, activate clicks
 * buttons and edit-cycles number inputs (committing on each bump); left/right slide a range input.
 * Renders gamepad hints via `useGamepadHint`.
 * @param roots The elements containing the rows, top to bottom
 * @param isBlocked When it returns true, navigation input is ignored
 * @returns Hint state, input source and autofocus jump
 */
export const useLobbyWizardFocus = (
  roots: () => (HTMLElement | null)[],
  isBlocked: () => boolean
) => {
  const editing = ref<HTMLElement | null>(null)
  const { focusedHint, inputSource, updateFocusedHint, onInputSource } = useGamepadHint(editing)

  const state: WizardFocusState = {
    roots,
    row: ref(0),
    col: ref(0),
    editing,
    updateFocusedHint
  }

  useMenuNavigation((action, source) => {
    if (isBlocked()) return
    onInputSource(source)
    runWizardAction(state, action, source)
  })

  return { focusedHint, inputSource, jumpToAutofocus: () => jumpToAutofocus(state) }
}
