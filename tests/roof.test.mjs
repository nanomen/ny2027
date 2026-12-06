import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initialShift,
  updateShift,
  delivered,
  cartPosition,
  cartInLane,
} from '../src/widgets/roof/shift.ts'

const start = () => updateShift(initialShift, { type: 'start' })
const lift = (state, lane, chute = lane) =>
  updateShift(state, {
    type: 'lift',
    lane,
    row: state.remaining[lane] - 1,
    chute,
  })
const send = (state, lane, elapsed) =>
  updateShift(state, { type: 'send', lane, elapsed })

test('Only exposed tiles move and the crew holds at most three, including swiped tiles', () => {
  let s = start()
  assert.equal(updateShift(s, { type: 'lift', lane: 0, row: 1, chute: 0 }), s)
  for (let i = 0; i < 3; i++) s = lift(s, i, 1)
  assert.deepEqual(s.chutes, [0, 3, 0])
  assert.deepEqual(lift(s, 0).remaining, s.remaining)
  assert.equal(delivered(s), 0)
  const paused = updateShift(s, { type: 'pause' })
  assert.equal(lift(paused, 0), paused)
})

test('The drawn cart determines delivery, bonus time and late or missed loads', () => {
  let s = start()
  for (let i = 0; i < 3; i++) s = lift(s, 0)
  assert.equal(cartPosition(0), 0)
  assert.ok(cartInLane(2, 2.35))
  const missed = send(s, 0, 2.35)
  assert.equal(missed.deadline, 21)
  assert.deepEqual(missed.chutes, s.chutes)
  const hit = send(missed, 0, 4.7)
  assert.equal(delivered(hit), 3)
  assert.equal(hit.deadline, 23)
  assert.equal(updateShift(hit, { type: 'timeout', elapsed: 21 }), hit)
  assert.equal(send(s, 0, 24).phase, 'lost')
  assert.equal(send(s, 2, 0), s)
})

test('Only complete delivery lowers the stretcher, then the game ends', () => {
  let s = start()
  for (let row = 0; row < 4; row++) {
    for (let lane = 0; lane < 3; lane++) s = lift(s, lane, 0)
    s = send(s, 0, row * 4.7)
  }
  assert.equal(delivered(s), 12)
  assert.equal(s.phase, 'lowering')
  assert.equal(updateShift(s, { type: 'timeout', elapsed: 50 }), s)
  assert.equal(updateShift(s, { type: 'landed' }).phase, 'won')
  assert.deepEqual(updateShift(s, { type: 'retry' }), initialShift)
})
