import assert from 'node:assert/strict'
import test from 'node:test'
import {
  initialShift,
  tileGoal,
  tilesRemoved,
  updateShift,
} from '../src/widgets/roof/shift.ts'

function lift(s, lane, row = s.remaining[lane] - 1) {
  return updateShift(s, { type: 'lift', lane, row })
}

test('One tap removes an exposed tile and immediately counts it', () => {
  assert.equal(tilesRemoved(initialShift), 0)
  const moved = lift(initialShift, 1)
  assert.equal(tilesRemoved(moved), 1)
  assert.deepEqual(moved.remaining, [3, 2, 3])
  assert.equal(lift(moved, 1, 2), moved) // A second tap on the removed tile.
  assert.equal(lift(moved, 1, 0), moved) // Still covered.
  assert.equal(tilesRemoved(lift(moved, 1)), 2)
})

test('Any exposed tile can be picked in any order until the opening is clear', () => {
  function play(s, count) {
    assert.equal(tilesRemoved(s), count)
    assert.equal(updateShift(s, { type: 'landed' }), s)
    if (count === tileGoal) {
      assert.equal(s.phase, 'open')
      return
    }
    assert.equal(s.phase, 'uncovering')
    assert.equal(updateShift(s, { type: 'lower' }), s)
    for (const [lane, remaining] of s.remaining.entries()) {
      if (remaining) play(lift(s, lane), count + 1)
      else assert.equal(lift(s, lane), s)
    }
  }
  play(initialShift, 0)
})

test('After nine tiles, lowering the stretcher completes the game and a replay resets it', () => {
  const opened = [1, 0, 1, 2, 1, 0, 0, 2, 2].reduce(
    (s, lane) => lift(s, lane),
    initialShift,
  )
  assert.equal(opened.phase, 'open')
  const lowering = updateShift(opened, { type: 'lower' })
  assert.equal(lowering.phase, 'lowering')
  assert.equal(updateShift(lowering, { type: 'lower' }), lowering)
  const won = updateShift(lowering, { type: 'landed' })
  assert.equal(won.phase, 'won')
  assert.equal(updateShift(won, { type: 'landed' }), won)
  assert.equal(updateShift(won, { type: 'retry' }), initialShift)
})
