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

describe('LobbyLayout rules panel', () => {
  it('titles the rules so they read as a panel of their own', async () => {
    const wrapper = mountLayout()
    await wrapper.get('button[aria-label="Show the rules"]').trigger('click')
    expect(wrapper.get('.lobby-layout__rules-title').text()).toBe('How to play')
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
  it('keeps the multiplayer panel closed until its button is clicked', async () => {
    // Arrange
    const wrapper = mountChatLayout()
    const sidebar = wrapper.get('.lobby-layout__sidebar')
    expect(sidebar.attributes('style')).toContain('display: none')

    // Act
    await wrapper.get('button[aria-label="Open multiplayer"]').trigger('click')

    // Assert
    expect(sidebar.attributes('style') ?? '').not.toContain('display: none')
  })

  it('marks the button when someone else writes, until the chat is opened', async () => {
    // Arrange
    const wrapper = mountChatLayout()
    await wrapper.setProps({ messages: [chatMessage('me', 'mine')] })
    expect(wrapper.find('.lobby-layout__chat-alert').exists()).toBe(false)

    // Act
    await wrapper.setProps({ messages: [chatMessage('me', 'mine'), chatMessage('Ann', 'hello')] })

    // Assert
    const alert = wrapper.get('.lobby-layout__chat-alert')
    expect(alert.text()).toBe('!')
    expect(alert.attributes('aria-label')).toBe('Ann: hello')
    await wrapper.get('button[aria-label="Open multiplayer"]').trigger('click')
    expect(wrapper.find('.lobby-layout__chat-alert').exists()).toBe(false)
    await wrapper.get('button[aria-label="Close multiplayer"]').trigger('click')
    expect(wrapper.find('.lobby-layout__chat-alert').exists()).toBe(false)
  })
})

describe('LobbyLayout leave dialog', () => {
  it('tells the game while it asks whether to leave', async () => {
    // Arrange
    const wrapper = mount(LobbyLayout, { props: { phase: 'playing' } })

    // Act
    wrapper.vm.requestLeave()
    await wrapper.vm.$nextTick()
    wrapper.findComponent({ name: 'LobbyUIConfirm' }).vm.$emit('cancel')

    // Assert
    expect(wrapper.emitted('leaveDialog')).toEqual([[true], [false]])
  })
})

describe('LobbyLayout chat in play', () => {
  it('opens the chat under the game once play begins, on any screen', async () => {
    // Arrange
    const wrapper = mount(LobbyLayout, {
      props: { phase: 'lobby', openChatInPlay: true },
      slots: { sidebar: '<p class="chat-slot">Chat</p>' }
    })

    // Act
    await wrapper.setProps({ phase: 'drawing' })

    // Assert
    expect(wrapper.get('.lobby-layout__sidebar').attributes('style') ?? '').not.toContain(
      'display: none'
    )
    expect(wrapper.classes()).toContain('lobby-layout--chat-under')
  })
})
