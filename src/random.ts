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

// FNV-1a on an ASCII key. Mix related keys with MurmurHash3 fmix32
// before drawing. Older offer streams rely on the unmixed sequence.
export function keyedRandom(key: string, mix = true) {
  let hash = 2166136261
  for (const char of key) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  }
  if (mix) {
    hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b)
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35)
    hash ^= hash >>> 16
  }
  return seeded32(hash >>> 0)
}
