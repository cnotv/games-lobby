import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import LobbyLayout from './LobbyLayout.vue'

const mountLayout = () =>
  mount(LobbyLayout, {
    props: { phase: 'lobby' },
    slots: { rules: '<p>Rules</p>' }
  })

describe('LobbyLayout header', () => {
  it('opens the rules from an icon button, not a text glyph', async () => {
    // Arrange
    const wrapper = mountLayout()
    const rulesButton = wrapper.get('button[aria-label="Show the rules"]')

    // Act
    await rulesButton.trigger('click')

    // Assert
    expect(rulesButton.classes()).toContain('lui-btn--icon')
    expect(rulesButton.find('svg').exists()).toBe(true)
    expect(rulesButton.text()).toBe('')
    const closeButton = wrapper.get('button[aria-label="Close the rules"]')
    expect(closeButton.find('svg').exists()).toBe(true)
    expect(closeButton.text()).toBe('')
  })
})

const chatMessage = (senderId: string, text: string) => ({
  id: text,
  senderId,
  senderName: senderId,
  text,
  timestamp: 0
})

const mountChatLayout = () =>
  mount(LobbyLayout, {
    props: { phase: 'lobby', localPeerId: 'me', messages: [] },
    slots: { sidebar: '<p class="chat-slot">Chat</p>' }
  })

describe('LobbyLayout chat', () => {
  it('keeps the chat closed until its button is clicked', async () => {
    // Arrange
    const wrapper = mountChatLayout()
    const sidebar = wrapper.get('.lobby-layout__sidebar')
    expect(sidebar.attributes('style')).toContain('display: none')

    // Act
    await wrapper.get('button[aria-label="Open the chat"]').trigger('click')

    // Assert
    expect(sidebar.attributes('style') ?? '').not.toContain('display: none')
  })

  it('tips what someone else wrote until the chat is opened', async () => {
    // Arrange
    const wrapper = mountChatLayout()
    await wrapper.setProps({ messages: [chatMessage('me', 'mine')] })
    expect(wrapper.find('.lobby-layout__chat-tip').exists()).toBe(false)

    // Act
    await wrapper.setProps({ messages: [chatMessage('me', 'mine'), chatMessage('Ann', 'hello')] })

    // Assert
    expect(wrapper.get('.lobby-layout__chat-tip').text()).toBe('Ann: hello')
    await wrapper.get('.lobby-layout__chat-tip').trigger('click')
    expect(wrapper.find('.lobby-layout__chat-tip').exists()).toBe(false)
    await wrapper.get('button[aria-label="Close the chat"]').trigger('click')
    expect(wrapper.find('.lobby-layout__chat-tip').exists()).toBe(false)
  })
})
