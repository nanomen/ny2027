import test from 'node:test'
import assert from 'node:assert/strict'
import {
  percentile,
  voiceRate,
  wallCount,
} from '../src/widgets/jericho/sound.ts'
test('Relative volume discounts soft notes and caps the gain from shouting', () => {
  assert.equal(percentile([-80, -80, -73, -75, -83], 0.6), -80)
  assert.equal(voiceRate(-61, -63, -54), 0)
  assert.deepEqual(
    [-49, -48, -43, -42, -39, -3].map((v) => voiceRate(v, -80, -39)),
    [0, 0.5, 0.5, 1, 1, 1],
  )
})
test('A section needs 600 ms of full signal; seven is the maximum', () => {
  assert.deepEqual(
    [0, 599, 600, 4199, 4200, 6000].map(wallCount),
    [0, 0, 1, 6, 7, 7],
  )
})
