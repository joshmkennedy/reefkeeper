import type { Trial } from './play.ts'

export type Rating = {
  variety: number
  replay: number
  turningPoint: string
  frustration: string
  change: string
  nextPlan: string
}

const score = { type: 'integer', minimum: 1, maximum: 10 }
const text = { type: 'string' }
const fields: Record<keyof Rating, typeof score | typeof text> = {
  variety: score, replay: score,
  turningPoint: text, frustration: text, change: text, nextPlan: text,
}

export const ratingSchema = {
  type: 'object', additionalProperties: false, required: Object.keys(fields), properties: fields,
}

export function ratingPrompt(result: ReturnType<Trial['summary']>) {
  if (result.status === 'unfinished') {
    throw new Error('Only finished games can be rated.')
  }
  return `Your game has ended. No further moves or tools. Assess the tactical decisions you actually made in this playthrough.
Score 1–10 independently for variety (how often your situation warranted a different decision) and replay (how compelling a different viable plan seems on the same draw).
A 1 means the same decision kept winning out, 5 means some alternatives, 10 means many distinct credible plans. A win or a loss alone says little about either score.
Give one short sentence each for turningPoint (one actual decision or event), frustration (one observed problem, or none), change (one concrete improvement, or none), and nextPlan (a specific available alternative you would try and why, or none). Cite choices you saw. Never invent a wave, option or event. Ignore presentation and input.
Final game record: ${JSON.stringify(result)}`
}

export type Rate = (result: ReturnType<Trial['summary']>) => Promise<Rating>
