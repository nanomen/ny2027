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
  catchGoal,
  catchTempo,
  lanes,
  newRound,
  settle,
} from '../src/widgets/eutychus/catch.ts'
import { route, completedStageCount } from '../src/content/journey.ts'

test('The new games continue saved five-stage journeys', () => {
  const saved = ['david', 'quiz-david', 'noah', 'quiz-noah', 'roof']
  assert.equal(route[completedStageCount(saved)], 'babel')
  assert.equal(route[completedStageCount([...saved, 'babel'])], 'eutychus')
  assert.equal(
    route[completedStageCount([...saved, 'babel', 'eutychus'])],
    'jericho',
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

test('All four windows appear before repeating a bag and the flights accelerate', () => {
  for (const random of [() => 0, () => 0.999, Math.random]) {
    const { falls } = newRound(random)
    assert.equal(new Set(falls.slice(0, 4).map((f) => f.lane)).size, 4)
    assert.ok(falls.every((f, i) => i === 0 || falls[i - 1].lane !== f.lane))
    assert.ok(falls[6].start < falls[5].land)
    let previousGap = Infinity
    for (let i = 1; i < falls.length; i++) {
      const gap = (falls[i].land - falls[i - 1].land) / catchTempo(i)
      assert.ok(gap < previousGap)
      previousGap = gap
    }
  }
})
test('Catch is judged on landing, eight saves win, third miss loses', () => {
  for (const miss of [0, 2, 3]) {
    let state = newRound()
    for (const [i, f] of state.falls.entries()) {
      assert.equal(settle(state, f.land - 1, f.lane), state)
      const chosen = i < miss ? lanes.find((l) => l !== f.lane) : f.lane
      const speed = catchTempo(state.next)
      state = settle(state, f.land, chosen)
      assert.ok(catchTempo(state.next) > speed)
      if (state.result) break
    }
    assert.equal(state.result, miss === 3 ? 'lost' : 'won')
    assert.equal(state.caught, miss === 3 ? 0 : catchGoal)
    assert.equal(state.missed, miss)
    assert.equal(settle(state, Infinity, lanes[0]), state)
  }
})
