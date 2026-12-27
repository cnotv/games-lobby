---
paths:
  - 'src/components/LobbyUI/**'
  - 'src/views/Games/**'
---

# LobbyUI and game views

## The kit is not optional

Any UI rendered over a game scene — HUDs, editor palettes and toolbars, countdowns, camera
controls — uses the LobbyUI kit: the `LobbyUI*` components in `src/components/LobbyUI/` and
the `--lui-*` tokens in `src/assets/styles/lobby-ui.scss`. Never style a game overlay with
the application theme tokens (`--color-background`, `--font-size-*`); those belong to app
chrome.

The look is minimal and clean but playful: transparent overlays with no solid panel
backgrounds or borders around groups, `--lui-font` with white fills and the layered
`--lui-text-shadow` outline, uppercase labels, `--lui-focus-color` on hover and focus, and
icon buttons with tiny key hints rather than labelled button rows. Straight borders use the
hand-drawn tokens (`--lui-radius-sketch*`); dividers use the `--lui-squiggle*` images.

- **Bring the stylesheet**: any view or component rendering a `LobbyUI*` component imports
  `@/assets/styles/lobby-ui.scss`; the kit components carry no stylesheet of their own. The font,
  `Darumadrop One`, is bundled from Fontsource in `src/main.ts`. Never load a font from Google or
  any other third party host.

- **Yes or no options are checkboxes**: a lobby option that is on or off is a `LobbyConfigField`
  of `type: 'checkbox'`, drawn like the Private toggle. Never a select with On and Off options.

- **Private by default**: a game's room starts private until the player chooses otherwise, and
  the choice is remembered per game. A game that cannot be played alone passes `needs-others` to
  `LobbyUIWizard`.
- **Picking one of a list** is a `LobbyConfigField` of `type: 'select'`, never a dropdown: it
  is drawn by `LobbyUIOptionSlider`, a stepped slider up to four values and sliding text
  beyond that or with `asText`. Left and right change it, up and down leave it. Past ten
  values it also gets an icon button listing all of them in `LobbyUIOptionDialog`; `showAll` forces
  that on or off. On its slider, either X button (PlayStation cross, Xbox X) or Enter opens it too.

- **Sliders fit their labels**: a `LobbyUIOptionSlider` is as wide as its longest label plus a gap
  for each step, never the full row. Its labels sit below the track, and the track ends flush
  with the knob at the first and last stop, never poking past it.
- **One row per option**: every input, slider, toggle or number sits on the same row as its option
  name, at any screen width, with any labels underneath the input. `LobbyUIRow` never stacks the
  control under the name.
- **Backgrounds**: each game view has one fixed dark, cold pastel hue in
  `src/config/gameBackgrounds.ts`, drawn by `gameBackground` as a single linear gradient, lighter
  at the top and darker at the bottom. No radial blobs, no random colours, no warm hues, no mixing
  of hues. A new game adds its own entry.
- **Text sizing**: every string uses one of the `--lui-text-*` presets. Never a raw `rem`,
  `px` or `clamp()` font size. If none fits, add a new token to `lobby-ui.scss` and document
  it there.
- **Key pills**: `LobbyUIKeyPill` takes separate `keyboard` and `gamepad` lists and renders
  only the set matching the device last used, tracked by `src/composables/useInputDevice.ts`
  and fed by every controls callback through `reportInputSource`. Never render both at once;
  omit the prop for a device with no binding and the pill hides itself.
- **Game tabs**: a game that needs a third tab next to Game and Controls passes
  `extraTabLabel` and fills the `extra` slot on `LobbyUIWizard`; its content uses the kit like
  any other over-scene UI. `RhythmGameSongsTab.vue` is the reference for a tab that accepts
  pasted code.
- **Showcase**: the LobbyUI showcase lives in generative-art
  ([`LobbyUIShowcase.vue`](https://github.com/cnotv/generative-art/blob/main/src/views/Tests/LobbyUIShowcase/LobbyUIShowcase.vue)),
  which keeps its own copy of the kit. A new `LobbyUI*` component or visual variant made here
  is added there too, so the two copies do not drift.

## Dialogs over a running or finished game

Every one is a transparent overlay, never a solid panel. Reference: `MarbleMadnessSummary.vue`.

1. **Shell** — root is `position: absolute; inset: 0`, flex column centred,
   `z-index: var(--z-overlay)`, `pointer-events: none`; the single content wrapper re-enables
   `pointer-events: all`. No background, border or box-shadow on any container. Result
   overlays have no backdrop at all — the scene stays visible. Blocking modal confirms blur
   rather than dim: `--lui-backdrop-tint` plus `backdrop-filter: blur(var(--lui-backdrop-blur))`
   on the backdrop only.
2. **Entrance** — the shared `.lui-slide-in` class on the content wrapper, with
   `.lui-slide-in--2` / `--3` staggering secondary sections. Never per-component keyframes.
3. **Typography** — dialogs sit over the scene, so they stay compact: title at
   `--lui-text-medium`, rows at `--lui-text-small`, hints at `--lui-text-small` or
   `--lui-text-tiny`. Every text element sets `--lui-font`, `--lui-text-color` and
   `--lui-text-shadow`; titles and buttons are uppercase; times and ranks use
   `font-variant-numeric: tabular-nums`.
4. **Semantics** — the winning row and any celebratory title is gold via
   `color: var(--lui-focus-color)` on its spans. Never a different yellow.
5. **Score rows** — rank (fixed `min-width`, centred), a small round colour dot, name
   (`flex: 1`, ellipsis), value. No backgrounds, no chips, no borders between rows: a
   player's identity is carried by their colour dot alone.
6. **Actions** — only `LobbyUIButton size="sm"`, `variant="cta"` for the primary action and
   `variant="ghost"` for secondary. Gate host-only actions with `v-if` and show a
   "Waiting for host…" line to everyone else. Key-triggered actions show their key with
   `LobbyUIKeyPill` inside the label.
7. **Focus** — auto-focus the primary CTA on mount for the player allowed to trigger it.
8. **Trap** — mount `useDialogFocusTrap(dialogRef)` from `src/composables/useDialogFocusTrap.ts`
   and render `LobbyUIFocusHint` with its hint state. The trap marks a modal scope, muting
   every non-modal `useMenuNavigation` handler behind it. Dialog-specific bindings register
   their own `useMenuNavigation(handler, undefined, { modal: true })`. Never leave background
   handlers live behind an open dialog, and never hand-build a dialog-local focus system.
   Background: [`documentation/docs/guides/lobbyui-dialog-focus.md`](../../documentation/docs/guides/lobbyui-dialog-focus.md).

## Game structure

Every game works in both solo and multiplayer unless the issue says otherwise, and auto-starts
in solo when only one player is present. Every game opens at `/games/<name>`, rendered inside
the Lobby.

Use the shared pieces rather than a per-game copy:

| Concern                                     | Use                                                 |
| ------------------------------------------- | --------------------------------------------------- |
| Page frame, rules button, multiplayer panel | `LobbyLayout`, with `messages` and `local-peer-id`  |
| Options, Private, join requests, Start      | `LobbyUIWizard`, wrapped in `<GameName>Lobby.vue`   |
| Room id                                     | `useRoomId()`; a new one only with `createRoomId()` |
| Name, colour, match-found, leave            | `useMultiplayerLobbyHandlers()`                     |
| Player list and chat                        | `MultiplayerSidebar` in the layout's `sidebar` slot |
| P2P session                                 | a co-located `use<GameName>Session.ts`              |

Rules live in their own template-only `<GameName>Rules.vue` next to the lobby, never inlined in
the view.

## Multiplayer constraints

- Never join a room id right after leaving it: Trystero hands back the room being torn down.
  The player already in a room stays; a move is announced from inside the matchmaker
  (`announceRoom`).
- Only the host searches, and a match does not end the search.
- A session reads name and colour at every send, and writes them to its own list entry too.
- Options that shape a round sit on the page; what is about the player sits in the panel.

Walkthrough: [`documentation/docs/guides/adding-game-to-lobby.md`](../../documentation/docs/guides/adding-game-to-lobby.md).

- **One sidebar for every multiplayer game**: a game renders inside `LobbyLayout` and fills its `sidebar` slot with `MultiplayerSidebar`, opened by the Users button in the header. The sidebar names the game and the room, then lists the players and the chat. A game never draws its own players list or room label.
