import type { LobbyConfigField } from '@/types/lobbyWizard'

const textOf = (field: LobbyConfigField): string => {
  if (field.type === 'checkbox') return field.value ? 'On' : 'Off'
  if (field.type === 'number') return String(field.value)
  return field.options.find(({ value }) => value === field.value)?.label ?? String(field.value)
}

/**
 * A lobby option as text the player can read but not change, for guests of a host-run room.
 * @param field - The editable field the host sees.
 * @returns A one option select drawn as text, with the same key and label.
 */
export const lobbyReadOnlyField = (field: LobbyConfigField): LobbyConfigField => {
  const text = textOf(field)
  return {
    type: 'select',
    key: field.key,
    icon: field.icon,
    label: field.label,
    value: text,
    asText: true,
    options: [{ value: text, label: text }]
  }
}
