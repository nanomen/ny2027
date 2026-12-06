import test from 'node:test'
import assert from 'node:assert/strict'
import { placeTier } from '../src/widgets/babel/stack.ts'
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

test('Babel keeps only the overlap, snaps near-perfect drops and rejects misses', () => {
  const top = { left: 28, width: 20 }
  assert.deepEqual(placeTier(top, 29), top)
  assert.deepEqual(placeTier(top, 17), { left: 28, width: 9 })
  assert.deepEqual(placeTier(top, 34), { left: 34, width: 14 })
  assert.equal(placeTier(top, 48), null)
  assert.equal(placeTier({ left: 48, width: 1 }, 49), null)
  assert.equal(placeTier(top, 5), null)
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
