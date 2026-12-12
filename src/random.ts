// The creature and temple generators use Park–Miller. Map and garden seeds
// use a 32-bit sequence, so changing algorithms would move existing scenery.
export function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

export function seeded32(state: number) {
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
