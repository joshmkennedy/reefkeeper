import assert from 'node:assert/strict'
import test from 'node:test'
import { Game } from '../src/game.ts'
import { contactAge, ImpactTiming } from '../src/impactTiming.ts'
import { route } from '../src/layout.ts'
import { WaveTransition } from '../src/waveTransition.ts'

test('each instant attack keeps its victim until contact, then pays out once visually', () => {
  for (const kind of ['drum', 'urchin', 'coral', 'anemone', 'maw', 'orchid'] as const) {
    const game = new Game()
    assert.ok(game.plant(route[20], kind))
    game.start()
    for (let i = 0; i < 180 && !game.impacts.length; i++) {
      game.update(1 / 60)
    }
    const impact = game.impacts[0]
    assert.ok(impact, kind)
    const { enemy, shot } = impact
    const hpBefore = Math.max(0, enemy.hp) + impact.damage
    const contact = contactAge(shot, 0)
    const view = new ImpactTiming()
    const bursts: number[] = []
    const draw = (t: number) => view.update(game, t, e => bursts.push(e.id))
    draw(0)
    assert.equal(view.health(enemy), hpBefore)
    draw(contact - 0.001)
    assert.equal(view.health(enemy), hpBefore)
    draw(contact + 0.001)
    assert.equal(view.health(enemy), Math.max(0, enemy.hp))
    assert.deepEqual(bursts, [])
    if (enemy.hp <= 0) {
      assert.ok(view.dying.has(enemy))
      assert.ok(!game.enemies.includes(enemy))
    }
    draw(contact + 0.02)
    draw(contact + 0.5)
    assert.equal(view.dying.size, 0)
    assert.deepEqual(bursts, enemy.hp <= 0 ? [enemy.id] : [])
  }
})

test('an overlapping lethal hit waits for the later chain hop and resets on a new board', () => {
  const game = new Game()
  game.start()
  game.update(1 / 60)
  const enemy = game.enemies[0]
  const shot = { id: 1, kind: 'coral', fromId: 1, toId: enemy.id, fromTower: false, from: route[0],
    to: route[1], age: 0, duration: 0.19 } as const
  enemy.hp = -50
  game.impacts.push({ enemy, damage: 4, shot, hop: 2 }, { enemy, damage: 9, shot, hop: 0 })
  game.kills.push(enemy)
  const view = new ImpactTiming()
  const draw = (t: number) => view.update(game, t, () => assert.fail('premature burst'))
  draw(0)
  assert.equal(view.health(enemy), 13)
  draw(0.08)
  assert.equal(view.health(enemy), 4)
  draw(0.25)
  assert.equal(view.health(enemy), 0)
  assert.equal(view.dying.size, 1)
  view.reset()
  draw(0)
  assert.equal(view.dying.size, 0)
})

test('a press cannot carry from combat or from the reward entrance into a choice', () => {
  const transition = new WaveTransition()
  assert.ok(transition.press(1, 10))
  transition.begin()
  assert.equal(transition.advance(0.75), false)
  assert.equal(transition.click(1, 770, false), false)
  assert.equal(transition.advance(0.25), true)
  transition.reveal(1010, true)
  assert.equal(transition.advance(1), false)
  assert.equal(transition.click(0, 1050, true), false)
  assert.equal(transition.press(2, 1400), false)
  assert.equal(transition.click(2, 1600, false), false)
  assert.equal(transition.click(1, 1601, false), false)
  assert.ok(transition.press(3, 1610))
  assert.ok(transition.click(3, 1620, false))
})

test('the next wave has a shorter entrance and keyboard activation stays available', () => {
  const transition = new WaveTransition()
  transition.begin()
  assert.equal(transition.advance(0), false)
  assert.equal(transition.advance(1), true)
  transition.reveal(1000, false)
  assert.equal(transition.press(1, 1200), false)
  assert.equal(transition.click(1, 1260, false), false)
  assert.ok(transition.click(0, 1261, true))
  transition.begin()
  transition.reset()
  assert.equal(transition.locked(0), false)
})
