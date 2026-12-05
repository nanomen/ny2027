export type Axis = 'h' | 'v'
export type Piece = { at: number; axis: Axis }
export const opening = [5, 6] as const
export const levels: Piece[][] = [
  [
    { at: 5, axis: 'v' },
    { at: 6, axis: 'v' },
    { at: 0, axis: 'h' },
    { at: 7, axis: 'v' },
    { at: 8, axis: 'v' },
  ],
  [
    { at: 7, axis: 'v' },
    { at: 1, axis: 'v' },
    { at: 8, axis: 'v' },
    { at: 2, axis: 'h' },
    { at: 6, axis: 'v' },
    { at: 0, axis: 'v' },
  ],
]
export const cells = (p: Piece) => [p.at, p.at + (p.axis === 'h' ? 1 : 4)]
export function slide(
  board: Piece[],
  index: number,
  direction: number,
): Piece[] | null {
  const piece = board[index]
  if (!piece || Math.abs(direction) !== 1) return null
  const at = piece.at + direction * (piece.axis === 'h' ? 1 : 4)
  const next = { ...piece, at }
  if (cells(next).some((n) => n < 0 || n >= 16)) return null
  if (
    piece.axis === 'h' &&
    cells(next).some((n) => Math.floor(n / 4) !== Math.floor(piece.at / 4))
  )
    return null
  const occupied = board.flatMap((p, i) => (i === index ? [] : cells(p)))
  if (cells(next).some((n) => occupied.includes(n))) return null
  return board.map((p, i) => (i === index ? next : p))
}
export const clear = (board: Piece[]) =>
  !board.some((p) => cells(p).some((n) => opening.some((goal) => goal === n)))
