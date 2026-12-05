import test from 'node:test'
import assert from 'node:assert/strict'
import { cells, clear, levels, slide } from '../src/widgets/roof/puzzle.ts'

for (const [index, board] of levels.entries()) {
  test(
    'Roof ' + (index + 1) + ' has a reachable opening within the move budget',
    () => {
      const occupied = board.flatMap(cells)
      assert.equal(new Set(occupied).size, occupied.length)
      assert.equal(clear(board), false)
      const queue = [{ board, moves: 0 }]
      const visited = new Set()
      const budget = index === 0 ? 8 : 12
      for (const current of queue) {
        if (clear(current.board)) return
        if (current.moves === budget) continue
        for (const tile of current.board.keys()) {
          for (const direction of [-1, 1]) {
            const next = slide(current.board, tile, direction)
            if (!next) continue
            const key = next.map((piece) => piece.at).join(',')
            if (visited.has(key)) continue
            visited.add(key)
            queue.push({ board: next, moves: current.moves + 1 })
          }
        }
      }
      assert.fail('Opening cannot be cleared within ' + budget + ' moves')
    },
  )
}
test('A horizontal tile cannot wrap around or pass through a neighbour', () => {
  assert.equal(slide([{ at: 2, axis: 'h' }], 0, 1), null)
  assert.equal(
    slide(
      [
        { at: 4, axis: 'h' },
        { at: 6, axis: 'v' },
      ],
      0,
      1,
    ),
    null,
  )
})
