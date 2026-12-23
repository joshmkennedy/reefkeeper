import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { CombatVersion, ReefId } from '../src/expeditionTypes.ts'
import { battleMap } from '../src/layout.ts'
import { reefMap, stopBriefing } from '../src/menu/atlas.ts'
import { openingChoice } from '../src/menu/opening.ts'
import { openShop } from '../src/offers.ts'
import { practiceRun } from '../src/practice.ts'

function at(reef: ReefId, version: CombatVersion = 3) {
  const options = new URLSearchParams({ roster: 'coral', combat: String(version) })
  return practiceRun(reef, () => false, options)
}

function shopping(reef: ReefId, version: CombatVersion = 3) {
  const run = at(reef, version)
  run.colony.shells = 2
  run.shop = openShop({ ...run.colony, index: run.index, seed: run.seed, wave: 1, combatVersion: version })
  return run
}

test('the starter choice is separate from both fresh and resumed reef maps', () => {
  const html = openingChoice({ coral: 'a', drum: 'b', urchin: 'c' })
  assert.deepEqual([...html.matchAll(/data-starter="(\w+)"/g)].map(match => match[1]), ['coral', 'drum', 'urchin'])
  assert.doesNotMatch(html, /Defend reef|waypoint/)
  for (const run of [null, at('temple')]) {
    const briefing = stopBriefing(battleMap('temple'), run)
    assert.match(briefing, /Defend reef/)
    assert.doesNotMatch(reefMap(run, false) + briefing, /data-starter|openers/)
  }
})

test('only the fresh current reef advertises its planting budget', () => {
  const run = at('ember', 21)
  run.colony.pearls = 142
  assert.match(stopBriefing(run.game.map, run), /Current · 142 pearls/)
  assert.doesNotMatch(stopBriefing(battleMap('kelp'), run), /142 pearls/)
  run.game.wave = 2
  assert.doesNotMatch(stopBriefing(run.game.map, run), /142 pearls/)
})

test('practice keeps opener choices exclusive when testing mixed teams', () => {
  for (const opener of ['drum', 'urchin'] as const) {
    const options = new URLSearchParams({ roster: opener + ',maw,clam' })
    const roster = practiceRun('crown', () => false, options).colony.roster
    assert.deepEqual(roster, [opener, 'maw', 'clam'])
    options.set('roster', opener + ',coral')
    assert.ok(!practiceRun('crown', () => false, options).colony.roster.includes(opener))
  }
})

test('each map reveals the route up to the current reef, including only the shops on that route', () => {
  const stages = [null, shopping('kelp'), at('ember'), shopping('mirror'), shopping('crown')]
  for (const [i, run] of stages.entries()) {
    const html = reefMap(run, false)
    assert.ok(html.includes(`${i} / 5 reclaimed`))
    assert.equal(html.match(/Reef \d locked/g)?.length ?? 0, 4 - i)
    assert.equal(html.match(/id="route-/g)?.length ?? 0, i)
    assert.equal(html.match(/shop-stop/g)?.length ?? 0, [0, 1, 1, 2, 3][i])
    assert.equal(html.includes('data-menu="shop"'), !!run?.shop)
    assert.equal(html.includes('id="ink-cover"'), i < 4)
  }
})

test('a new reef without a shop still offers entry before switching to resume', () => {
  const run = at('ember')
  const { map } = run.game
  assert.match(stopBriefing(map, run), /Defend reef/)
  assert.ok(run.game.plant({ x: -5, z: 0 }, 'coral'))
  assert.match(stopBriefing(map, run), /Resume wave 1/)
  assert.match(stopBriefing(battleMap('kelp'), run), /Current reef/)
})

test('course previews and departure warnings reflect the active expedition', () => {
  const mirror = shopping('mirror')
  const crown = shopping('crown')
  const short = shopping('ember', 2)
  const kelp = battleMap('kelp')

  assert.match(stopBriefing(kelp, mirror), /kelp-fork\.webp/)
  assert.match(stopBriefing(kelp, mirror), /1 gate · 2 routes · 5 waves/)
  assert.match(stopBriefing(mirror.game.map, mirror), /2 gates · 2 routes · 5 waves/)
  assert.match(stopBriefing(mirror.game.map, mirror), /2 shells carry over/)
  assert.match(stopBriefing('shop', crown), /2 shells to spend/)
  assert.match(stopBriefing(crown.game.map, crown), /3 gates · 3 routes · 5 waves/)
  assert.match(stopBriefing(crown.game.map, crown), /Last shop · 2 unspent shells/)

  const html = reefMap(short, false)
  assert.match(html, /2 \/ 3 reclaimed/)
  assert.equal(html.match(/shop-stop/g)?.length, 2)
  assert.doesNotMatch(html, /ink-cover|Reef \d locked/)
  assert.match(stopBriefing(kelp, short), /kelp\.webp/)
  assert.match(stopBriefing(kelp, short), /1 gate · 1 route · 3 waves/)
  assert.match(stopBriefing(short.game.map, short), /Last shop · 2 unspent shells/)
})

test('the preview, active board and earlier reef briefings follow the expedition seed', () => {
  const run = at('crown', 24)
  const temple = battleMap('temple')
  assert.match(stopBriefing(temple, null, run.seed), /temple-8.webp/)
  assert.match(stopBriefing(temple, run), /temple-8.webp/)
  assert.match(stopBriefing(run.game.map, run), /crown-7.webp/)
  assert.match(stopBriefing(temple, at('crown', 23)), /temple-6.webp/)
  assert.doesNotMatch(stopBriefing(temple, at('crown', 22)), /temple-6.webp/)
})
