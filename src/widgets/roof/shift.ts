export const rows = 3
export const laneNames = ['слева', 'по центру', 'справа'] as const
export const tileGoal = rows * laneNames.length

type Tile = { lane: number; row: number }
type Shift = {
  phase: 'uncovering' | 'open' | 'lowering' | 'won'
  remaining: number[]
  lastLift: Tile | null
}

export const initialShift: Shift = {
  phase: 'uncovering',
  remaining: laneNames.map(() => rows),
  lastLift: null,
}

export const tilesRemoved = (s: Shift) =>
  tileGoal - s.remaining.reduce((total, count) => total + count, 0)

type Action = ({ type: 'lift' } & Tile) | { type: 'lower' | 'landed' | 'retry' }

export function updateShift(s: Shift, action: Action): Shift {
  switch (action.type) {
    case 'lift': {
      const { lane, row } = action
      if (s.phase !== 'uncovering' || row < 0 || row !== s.remaining[lane] - 1)
        return s
      const remaining = s.remaining.map((count, i) =>
        i === lane ? count - 1 : count,
      )
      return {
        remaining,
        lastLift: { lane, row },
        phase: remaining.every((count) => count === 0) ? 'open' : 'uncovering',
      }
    }
    case 'lower':
      return s.phase === 'open' ? { ...s, phase: 'lowering' } : s
    case 'landed':
      return s.phase === 'lowering' ? { ...s, phase: 'won' } : s
    case 'retry':
      return initialShift
  }
}
