import test from 'node:test'
import assert from 'node:assert/strict'
import { percentile, voiceRate } from '../src/widgets/jericho/sound.ts'
import {
  advance,
  court,
  newArcade,
  paddleWidth,
  serve,
} from '../src/widgets/jericho/arcade.ts'

test('Relative volume discounts soft notes and caps the gain from shouting', () => {
  assert.equal(percentile([-80, -80, -73, -75, -83], 0.6), -80)
  assert.equal(voiceRate(-61, -63, -54), 0)
  assert.deepEqual(
    [-49, -48, -43, -42, -39, -3].map((v) => voiceRate(v, -80, -39)),
    [0, 0.5, 0.5, 1, 1, 1],
  )
})

test('The bat aims with either edge; keyboard and pointer targets stop at the rails', () => {
  const initial = newArcade()
  assert.equal(advance(initial, 0.1, -500, 0).ball.x, paddleWidth(initial) / 2)
  assert.equal(
    advance(initial, 0.1, 500, 0).ball.x,
    court.width - paddleWidth(initial) / 2,
  )
  for (const offset of [-20, 0, 20]) {
    const state = serve(initial)
    state.ball = {
      x: 160 + offset,
      y: court.paddleY - court.radius - 1,
      vx: 0,
      vy: 180,
    }
    const hit = advance(state, 0.02, 160, 0)
    assert.equal(Math.sign(hit.ball.vx), Math.sign(offset))
    assert.ok(hit.ball.vy < 0)
  }
})
test('Armour cracks on a normal hit. Charged hits break adjacent bricks, score chains and consume the charge', () => {
  const game = serve(newArcade())
  const brick = game.bricks.find((b) => b.kind === '+')
  game.ball = {
    x: brick.x + 20,
    y: brick.y + court.brickHeight + court.radius + 1,
    vx: 0,
    vy: -180,
  }
  const normal = advance(game, 0.015, 160, 0)
  assert.equal(normal.bricks.find((b) => b.id === brick.id).hp, 1)
  assert.equal(normal.broken, 0)
  assert.ok(normal.ball.vy > 0)
  assert.equal(brick.hp, 2)
  const charged = advance({ ...game, charge: 1 }, 0.015, 160, 0)
  assert.ok(charged.broken >= 3)
  assert.ok(charged.score > 100 * charged.broken)
  assert.equal(charged.charge, 0)
  assert.ok(charged.cooldown > 0)
  assert.ok(charged.drops.length)
  assert.equal(charged.impact.burst, true)
})
test('A caught capsule widens the bat, and a lost serve costs exactly one ball', () => {
  let state = serve(newArcade())
  state.drops = [{ x: 160, y: court.paddleY - 4 }]
  state = advance(state, 0.02, 160, 0)
  assert.ok(state.wideTime > 7.9)
  assert.ok(paddleWidth(state) > paddleWidth(newArcade()))
  for (let lives = 2; lives >= 0; lives--) {
    state = serve(state)
    state.ball = { x: 5, y: court.height + court.radius - 1, vx: 0, vy: 300 }
    state = advance(state, 0.02, 160, 1)
    assert.equal(state.lives, lives)
    assert.equal(state.phase, lives ? 'serve' : 'over')
    assert.equal(state.wideTime, 0)
  }
  assert.equal(advance(state, 1, 160, 1), state)
})
test('Aimed rebounds and the horn can clear all three gates from a normal serve', () => {
  let s = newArcade()
  const seen = new Set()
  for (
    let i = 0;
    i < 60 * 500 && s.phase !== 'over' && s.phase !== 'clear';
    i++
  ) {
    if (s.phase === 'serve') {
      seen.add(s.gate)
      s = serve(s)
    }
    const { ball } = s
    const tile = s.bricks
      .filter((b) => b.hp > 0)
      .sort(
        (a, b) => Math.abs(a.x + 20 - ball.x) - Math.abs(b.x + 20 - ball.x),
      )[0]
    const angle = Math.atan2(tile.x + 20 - ball.x, court.paddleY - tile.y)
    const target = ball.x - ((angle / 1.12) * paddleWidth(s)) / 2
    s = advance(s, 1 / 60, target, 1)
  }
  assert.equal(s.phase, 'clear')
  assert.equal(seen.size, 3)
  assert.ok(s.score >= 100 * s.broken)
})
