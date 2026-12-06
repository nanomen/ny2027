import test from 'node:test'
import assert from 'node:assert/strict'
import {
  dropTier,
  axisFor,
  windFor,
  floorGoal,
  foundation,
} from '../src/widgets/babel/stack.ts'
import {
  initialWatch,
  updateWatch,
  outcome,
} from '../src/widgets/eutychus/watch.ts'
import { route, completedStageCount } from '../src/content/journey.ts'

test('The new games continue saved five-stage journeys', () => {
  const saved = ['david', 'quiz-david', 'noah', 'quiz-noah', 'roof']
  assert.equal(route[completedStageCount(saved)], 'babel')
  assert.equal(route[completedStageCount([...saved, 'babel'])], 'eutychus')
  assert.equal(
    completedStageCount([...saved, 'babel', 'eutychus']),
    route.length,
  )
})

test('Babel changes axes on floor three and previews drift from floor five', () => {
  assert.equal(floorGoal, 8)
  assert.deepEqual([1, 2, 3, 4, 5].map(axisFor), ['x', 'x', 'z', 'x', 'z'])
  assert.equal(windFor(4), 0)
  assert.notEqual(windFor(5), 0)
  assert.ok(Math.abs(windFor(100)) <= 8)
})

test('Each axis clips separately and two precise landings restore the narrowest side', () => {
  const clipped = dropTier(foundation, 'x', foundation.x + 10, 0)
  assert.equal(clipped.tier.width, 32)
  assert.equal(clipped.tier.depth, 42)
  const narrower = dropTier(clipped.tier, 'z', foundation.z - 6, 1)
  assert.equal(narrower.tier.depth, 36)
  assert.equal(narrower.streak, 0)
  const first = dropTier(narrower.tier, 'z', narrower.tier.z, 0)
  const second = dropTier(first.tier, 'x', first.tier.x, first.streak)
  assert.equal(second.tier.width, 38)
  assert.equal(second.streak, 0)
  assert.ok(second.recovered)
  assert.equal(
    dropTier(foundation, 'z', foundation.z + foundation.depth, 0),
    null,
  )
})

test('Eutychus needs three sleeping calls; completed rounds ignore stale events', () => {
  let state = initialWatch
  for (let i = 0; i < 3; i++) {
    state = ['start', 'doze', 'call', 'timeout'].reduce(updateWatch, state)
    assert.equal(state.wakes, i + 1)
    assert.equal(state.mistakes, 0)
    assert.equal(outcome(state), i === 2 ? 'won' : null)
  }
  assert.equal(updateWatch(state, 'start'), state)
  assert.deepEqual(updateWatch(state, 'retry'), initialWatch)
})

test('Eutychus counts an early call and a late call, and pauses when hidden', () => {
  let state = ['start', 'pause', 'doze', 'timeout'].reduce(
    updateWatch,
    initialWatch,
  )
  assert.equal(state.phase, 'ready')
  assert.equal(state.mistakes, 0)
  state = ['start', 'call', 'start', 'doze', 'timeout'].reduce(
    updateWatch,
    state,
  )
  assert.equal(outcome(state), 'lost')
  assert.deepEqual(updateWatch(state, 'retry'), initialWatch)
})
