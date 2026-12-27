/**
 * Make a deterministic random generator, so every peer shuffles a deal the same way.
 * @param seed - Any integer; the same seed always yields the same sequence.
 * @returns A function returning numbers from 0 up to, not including, 1.
 */
export const createSeededRandom = (seed: number): (() => number) => {
  const state = { value: seed >>> 0 }
  return () => {
    state.value = (state.value + 0x6d2b79f5) >>> 0
    const mixed = Math.imul(state.value ^ (state.value >>> 15), state.value | 1)
    const scrambled = mixed ^ (mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61))
    return ((scrambled ^ (scrambled >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Shuffle a list without changing it, with the given generator.
 * @param items - The list to shuffle.
 * @param random - A generator from `createSeededRandom`.
 * @returns A new, shuffled list.
 */
export const shuffleWithRandom = <Item>(items: Item[], random: () => number): Item[] =>
  items
    .map((item) => ({ item, order: random() }))
    .sort((first, second) => first.order - second.order)
    .map(({ item }) => item)
