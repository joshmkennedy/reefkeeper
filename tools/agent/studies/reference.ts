// Internal layouts frozen before the arrival and price comparisons.
// Regenerate with buildSearch and toleranceStudy refine, then compare by name.
import type { Plan } from './strategyStudy.ts'

export const reference: Plan[] = [
  { name: 'ambush', plants: [['sponge', -27, 0.5, 1], ['veil', -27, 3, 3], ['maw', -28.5, 2.5, 2], ['veil', -1, 2.5, 2], ['sponge', 29.5, -1.5, 2], ['maw', -5.5, 0.5, 1]] },
  { name: 'barrage', plants: [['veil', -29, 0.5, 3], ['reed', 29, -4, 3], ['reed', -27, 2.5, 2], ['clam', -19.5, 14, 3], ['veil', 27.5, -2.5, 2], ['clam', -5, 0.5, 2]] },
  { name: 'coral', plants: [['coral', 27.5, 0, 3], ['anemone', 28.5, -2, 3], ['coral', 29.5, -1, 2], ['coral', -26, 1.5, 2], ['anemone', 27.5, 0.5, 2], ['coral', -5, -1, 3]] },
  { name: 'drag', plants: [['veil', -29, 0, 3], ['reed', 30.5, -3, 3], ['orchid', 30.5, -5, 1], ['veil', -27.5, 5, 3], ['orchid', 27.5, -1.5, 3], ['reed', -3.5, 2, 2]] },
  { name: 'focus', plants: [['reed', 30.5, -3, 3], ['anemone', 31.5, -1.5, 2], ['reed', -28, 3.5, 3], ['sponge', 28, -1.5, 3], ['sponge', 28, -2, 2], ['anemone', -6.5, 0, 2]] },
  { name: 'garden', plants: [['veil', -29, 5, 3], ['maw', -26, 3, 3], ['orchid', 30.5, 3, 3], ['veil', 11.5, -14.5, 1], ['maw', 27.5, -2, 1], ['orchid', -4, 1.5, 1]] },
  { name: 'hunt', plants: [['reed', -27.5, 1.5, 3], ['maw', 31, -3.5, 2], ['sponge', -26, 0.5, 2], ['reed', -27, 0.5, 3], ['maw', 27, -2, 3], ['sponge', -4.5, 0, 3]] },
  { name: 'hunter', plants: [['sponge', 27, -1.5, 2], ['maw', 29, -0.5, 2], ['spore', 28.5, -2, 3], ['sponge', -28, 2.5, 2], ['maw', 28, -1, 1], ['spore', -5.5, 0.5, 2]] },
  { name: 'lockdown', plants: [['reed', 29, -2.5, 3], ['clam', 29.5, -0.5, 1], ['sponge', 29, -4.5, 3], ['reed', -28.5, 3, 3], ['sponge', 27, -1.5, 2], ['clam', -4, 0, 2]] },
  { name: 'lure', plants: [['veil', 28, 0.5, 3], ['orchid', 28.5, -2, 2], ['anemone', 29.5, -0.5, 3], ['veil', -27.5, 1, 2], ['orchid', 29.5, -2, 3], ['anemone', -6.5, 1.5, 2]] },
  { name: 'nursery', plants: [['reed', 30, -5, 3], ['clam', -27, 3.5, 2], ['anemone', 29.5, -2, 2], ['reed', -27, 1, 3], ['clam', 26.5, -0.5, 1], ['anemone', -5, -1, 3]] },
  { name: 'original', plants: [['spore', -4, 1.5, 3], ['anemone', -5.5, 0, 3], ['coral', -28, 3.5, 1], ['spore', -28, 2.5, 2], ['anemone', 27.5, -2.5, 2], ['coral', -6, 1, 3]] },
  { name: 'toxic', plants: [['maw', 26.5, -1.5, 1], ['anemone', 29, -1.5, 3], ['veil', 29.5, -1, 3], ['veil', -26.5, 2, 3], ['anemone', 28.5, -2.5, 2], ['maw', -6, 0, 2]] },
  { name: 'drag-faster', plants: [['reed', 30, -5.5, 3], ['veil', -25.5, 3.5, 3], ['orchid', 29.5, 0, 1], ['veil', -0.5, 2, 2], ['orchid', -29, 3.5, 3], ['reed', -3.5, 2, 2]] },
  { name: 'garden-reactions', plants: [['veil', 28, 1.5, 3], ['maw', 28.5, -5.5, 2], ['orchid', 31, -3, 1], ['veil', -25.5, 4.5, 2], ['maw', 29.5, -1, 3], ['orchid', -4.5, 1, 3]] },
  { name: 'barrage-faster', plants: [['reed', 30.5, -4.5, 3], ['veil', -25, 2, 3], ['reed', -27.5, 1, 3], ['clam', -26.5, 0.5, 3], ['veil', 27.5, -2.5, 2], ['clam', -5, 0.5, 2]] },
  { name: 'hunt-faster', plants: [['reed', 30, -5, 3], ['maw', 30, -2, 1], ['sponge', 30, 0, 1], ['reed', -28.5, 3, 2], ['maw', 29.5, -2.5, 3], ['sponge', -3.5, -1, 2]] },
]

// The last four entries refine earlier placements for the same roster.
export const preferred = new Map(reference.map(plan => [plan.name.split('-')[0], plan]))
