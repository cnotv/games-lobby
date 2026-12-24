export const AVATAR_EYES = [
  'googly',
  'cyclops',
  'sleepy',
  'dizzy',
  'shifty',
  'shades',
  'tiny',
  'three',
  'hearts',
  'lashes',
  'knockout',
  'monocle',
  'happy',
  'wink',
  'angry',
  'sad',
  'surprised',
  'crying',
  'rolling',
  'starry'
] as const
export const AVATAR_MOUTHS = [
  'buck',
  'tongue',
  'gappy',
  'laugh',
  'moustache',
  'wobbly',
  'kiss',
  'fangs',
  'braces',
  'grimace',
  'shout',
  'pacifier',
  'smile',
  'frown',
  'smirk',
  'ooh',
  'blep',
  'cat',
  'gum',
  'pout'
] as const
export const AVATAR_HAIRS = [
  'none',
  'propeller',
  'mohawk',
  'curls',
  'banana',
  'egg',
  'party',
  'chick',
  'crown',
  'tophat',
  'bunny',
  'cactus',
  'antenna',
  'mushroom',
  'bow',
  'horns'
] as const

export const AVATAR_INK = '#1431dc'
export const AVATAR_YELLOW = '#f6e24b'
export const AVATAR_TEAL = '#7fe3cb'
export const AVATAR_CORAL = '#ff6f61'
export const AVATAR_ORANGE = '#ffa62b'

/** A light skin for each player colour, which are all too dark to draw a blue face on. */
export const AVATAR_SKINS: Record<string, string> = {
  '#d32f2f': '#ff9d94',
  '#1565c0': '#92ccff',
  '#ef6c00': '#ffbd7a',
  '#2e7d32': '#97e2a0',
  '#6a1b9a': '#cba6ff',
  '#ad1457': '#ff9bf3',
  '#37474f': '#c5d0d8'
}
export const AVATAR_DEFAULT = { eyes: 'googly', mouth: 'buck', hair: 'none' } as const
export const AVATAR_STORAGE_KEY = 'game-avatar'
