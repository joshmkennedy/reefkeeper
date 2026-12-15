import assert from 'node:assert/strict'
import { test } from 'node:test'
import { trophies } from '../src/blessings.ts'
import { Game } from '../src/game.ts'
import { blessingChoices, gifts, waveBounty } from '../src/rewards.ts'
import { Expedition } from '../src/expedition.ts'

test('the compact tray groups repeated blessings without changing the expedition history', () => {
  const game = new Game()
  assert.equal(trophies(game.blessings, 'earned-'), '')

  assert.ok(game.plant({ x: -4, z: -1 }, 'coral'))
  assert.ok(game.plant({ x: 8, z: 0 }, 'anemone'))
  for (const pick of [0, 1]) {
    assert.ok(game.start())
    game.update(100)
    assert.ok(game.choose(pick))
    if (game.wave === 2) {
      assert.ok(game.plant({ x: 4, z: 5 }, 'spore'))
    }
  }

  const before = game.blessings.slice()
  const tray = trophies(game.blessings, 'earned-')
  assert.match(tray, /Deep Current ×2/)
  assert.equal(tray.match(/class="relic"/g)?.length, 1)
  assert.equal(game.blessings.length, 2)
  assert.deepEqual(game.blessings, before)
})

test('each odd clear draws three distinct gifts and the next build keeps the same reward and healing rules', () => {
  let run = new Expedition({ seed: 106 })
  const picks: number[] = []
  assert.ok(run.game.plant({ x: -4, z: -1 }, 'coral'))

  for (let wave = 1; wave <= 10; wave++) {
    assert.equal(run.game.phase, 'build')
    assert.equal(run.game.wave, wave)
    assert.equal(run.game.blessings.length, Math.floor(wave / 2))
    const balance = run.game.pearls
    assert.ok(run.start())

    // A cleared queue isolates the transition from individual school difficulty.
    const active = run.snapshot()!
    active.game.queue = []
    active.game.towers[0].hp = 1
    run = new Expedition({ saved: active })
    assert.ok(run.update(1))
    assert.equal(run.game.turrets[0].hp, 100)

    if (wave === 10) {
      assert.ok(run.evolution)
      assert.equal(run.game.pearls, balance + run.evolution.bounty)
      break
    }

    assert.equal(run.game.pearls, balance + waveBounty)
    if (run.game.phase === 'reward') {
      picks.push(wave)
      const pending = run.game.rewards
      assert.equal(new Set(pending.map(r => r.id)).size, 3)
      run = new Expedition({ saved: run.snapshot() })
      assert.deepEqual(run.game.rewards, pending)
      assert.ok(run.chooseBlessing(0))
    }
    assert.equal(run.chooseBlessing(0), false)
  }

  assert.deepEqual(picks, [1, 3, 5, 7, 9])
  assert.equal(run.game.blessings.length, 5)
})

test('blessing draws vary across seeds, reefs and picks while previous expeditions keep their cards', () => {
  const draws = new Set<string>()
  for (let seed = 0; seed < 256; seed++) {
    const cards = blessingChoices(seed, 'temple', 6, 0)
    assert.ok(cards.some(card => card === gifts.power || card === gifts.haste || card === gifts.reach))
    draws.add(cards.map(card => card.id).sort().join(','))
  }
  assert.equal(draws.size, 10)
  const first = blessingChoices(106, 'temple', 6, 0)
  assert.notDeepEqual(first, blessingChoices(106, 'kelp', 6, 0))
  assert.notDeepEqual(first, blessingChoices(106, 'temple', 6, 1))
  assert.deepEqual(blessingChoices(106, 'temple', 5, 1), [gifts.haste, gifts.power, gifts.restore])
})

test('new health scaling starts after the first skipped offer and preserves earlier saves', () => {
  const previous = new Expedition({ seed: 106, combatVersion: 5 })
  const current = new Expedition({ seed: 106 })
  const stats = (run: Expedition, wave: number) => {
    const saved = run.snapshot()!
    saved.game.wave = wave
    return new Expedition({ saved }).game.enemyStats('crab', 'standard')
  }

  for (const wave of [1, 2]) {
    assert.deepEqual(stats(current, wave), stats(previous, wave))
  }
  const old = stats(previous, 3)
  assert.equal(old.hp, 282)
  assert.deepEqual(stats(current, 3), { ...old, hp: 239 })
})
