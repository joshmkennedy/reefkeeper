import type { Trial } from './play.ts'

export type Rating = {
  fun: number
  agency: number
  variety: number
  replay: number
  turningPoint: string
  frustration: string
  change: string
}

const score = { type: 'integer', minimum: 1, maximum: 10 }
const text = { type: 'string' }
const fields: Record<keyof Rating, typeof score | typeof text> = {
  fun: score, agency: score, variety: score, replay: score,
  turningPoint: text, frustration: text, change: text,
}

export const ratingSchema = {
  type: 'object', additionalProperties: false, required: Object.keys(fields), properties: fields,
}

export function ratingPrompt(result: ReturnType<Trial['summary']>) {
  if (result.status === 'unfinished') {
    throw new Error('Only finished games can be rated.')
  }
  return `Your game has ended. No further moves or tools. Give a candid playtest rating for the tactical experience of this specific playthrough from your own decisions and the events below.
Score 1–10 independently for fun (overall engagement), agency (consequential choices), variety (different decisions within this game), replay (interest in trying a different plan).
A 1 is very poor, 5 is mixed, 10 is exceptional. A close loss can be engaging. An easy win can be dull. Ignore presentation, input and any other game you have not experienced.
Give a short sentence each for turningPoint (one actual decision or event), frustration (one observed problem, or none) and change (one concrete improvement, or none). Never invent a wave, option or event.
Final game record: ${JSON.stringify(result)}`
}

export type Rate = (result: ReturnType<Trial['summary']>) => Promise<Rating>
