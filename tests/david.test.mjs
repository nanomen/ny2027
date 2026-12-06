import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initialRound,
  play,
  planShot,
  pointAt,
  valley,
} from '../src/widgets/david/throw.ts'

const choose = (state, step, value) =>
  play(state, { type: 'choose', step, value })

test('A throw needs a power lock followed by an angle lock and uses one stone', () => {
  assert.equal(choose(initialRound, 'angle', 50), initialRound)
  const aimed = choose(initialRound, 'power', 75)
  assert.equal(aimed.phase, 'angle')
  assert.equal(aimed.stones, 5)
  assert.equal(choose(aimed, 'power', 90), aimed)
  const flight = choose(aimed, 'angle', 50)
  assert.equal(flight.stones, 4)
  assert.equal(flight.phase, 'flight')
  assert.equal(choose(flight, 'angle', 20), flight)
  assert.equal(play(flight, { type: 'land' }).phase, 'won')
})
test('Manual adjustments survive pending sweep ticks and a retry starts fresh', () => {
  const manual = play(initialRound, {
    type: 'move',
    step: 'power',
    value: 80,
    manual: true,
  })
  assert.equal(play(manual, { type: 'move', step: 'power', value: 42 }), manual)
  let state = manual
  for (let i = 1; i <= 5; i++) {
    state = choose(choose(state, 'power', 0), 'angle', 18)
    state = play(state, { type: 'land' })
    assert.equal(state.stones, 5 - i)
    assert.equal(state.phase, i === 5 ? 'lost' : 'power')
    assert.equal(play(state, { type: 'land' }), state)
  }
  assert.deepEqual(play(state, { type: 'retry' }), initialRound)
})
test('The displayed flight stops at the target, the ground or the edge; both settings change the outcome', () => {
  const hit = planShot(75, 50)
  assert.equal(hit.outcome, 'hit')
  assert.deepEqual(pointAt(hit, 0), valley.hand)
  const contact = pointAt(hit, hit.end)
  assert.ok(
    Math.hypot(contact.x - valley.sun.x, contact.y - valley.sun.y) <=
      valley.sun.radius,
  )
  const short = planShot(0, 50)
  assert.equal(short.outcome, 'short')
  assert.equal(pointAt(short, short.end).y, valley.ground)
  assert.equal(planShot(75, 18).outcome, 'low')
  const high = planShot(100, 57)
  assert.equal(high.outcome, 'high')
  assert.equal(pointAt(high, high.end).x, valley.width)
})
