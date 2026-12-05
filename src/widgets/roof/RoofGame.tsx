import { useRef, useState, type PointerEvent } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  MoveHorizontal,
  MoveVertical,
  RotateCcw,
  Star,
} from 'lucide-react'
import { useRound, WidgetFrame } from '../shared/WidgetFrame'
import type { GameWidgetProps } from '../shared/types'
import { clear, levels, opening, slide } from './puzzle'
export function RoofGame({ onClose, onResult }: GameWidgetProps) {
  const { result, finish, reset } = useRound(onResult)
  const [level, setLevel] = useState(0)
  const [board, setBoard] = useState(levels[0])
  const [selected, select] = useState<number | null>(null)
  const [moves, setMoves] = useState(0)
  const pointer = useRef<{ x: number; y: number; index: number } | null>(null)
  const limit = level === 0 ? 8 : 12
  function start(index: number) {
    setLevel(index)
    setBoard(levels[index])
    setMoves(0)
    select(null)
    pointer.current = null
  }
  function move(index: number, direction: number) {
    const next = slide(board, index, direction)
    if (!next || result) return
    setMoves(moves + 1)
    setBoard(next)
    if (clear(next)) {
      if (level + 1 === levels.length) finish('won')
      else start(level + 1)
    } else if (moves + 1 >= limit) finish('lost')
  }
  function release(event: PointerEvent<HTMLButtonElement>, index: number) {
    const from = pointer.current
    pointer.current = null
    if (!from || from.index !== index) return
    const horizontal = board[index].axis === 'h'
    const delta = horizontal ? event.clientX - from.x : event.clientY - from.y
    const size = event.currentTarget.getBoundingClientRect()
    if (Math.abs(delta) > (horizontal ? size.width : size.height) / 7)
      move(index, Math.sign(delta))
  }
  const vertical = selected !== null && board[selected]?.axis === 'v'
  const Back = vertical ? ArrowUp : ArrowLeft
  const Forward = vertical ? ArrowDown : ArrowRight
  const controls = (
    <div className="ny-roof-controls">
      {[-1, 1].map((dir) => (
        <button
          className="ny-icon-button"
          key={dir}
          disabled={selected === null || !slide(board, selected, dir)}
          aria-label={
            dir < 0
              ? vertical
                ? 'Вверх'
                : 'Влево'
              : vertical
                ? 'Вниз'
                : 'Вправо'
          }
          onClick={() => selected !== null && move(selected, dir)}
        >
          {dir < 0 ? <Back /> : <Forward />}
        </button>
      ))}
      <button
        className="ny-icon-button"
        aria-label="Сначала на этом уровне"
        onClick={() => start(level)}
      >
        <RotateCcw />
      </button>
    </div>
  )
  return (
    <WidgetFrame
      title="Снимите крышу!"
      theme="roof"
      instruction="Освободи две клетки со звёздами. Сдвинь плитку пальцем или выбери её и нажми стрелку."
      status={
        'Уровень ' + (level + 1) + ' / 2 · Ходы: ' + moves + ' / ' + limit
      }
      controls={controls}
      result={result}
      onClose={onClose}
      retry={() => {
        start(0)
        reset()
      }}
      message={
        result === 'won'
          ? 'Проём свободен. Друзья бережно опускают носилки в дом.'
          : 'Ходы закончились. Попробуй сдвинуть плитки в другом порядке.'
      }
    >
      <div className="ny-roof-board">
        {opening.map((n) => (
          <span
            key={n}
            className="ny-opening"
            style={{ gridRow: 1 + Math.floor(n / 4), gridColumn: 1 + (n % 4) }}
          >
            <Star />
          </span>
        ))}
        {board.map((piece, i) => (
          <button
            key={i}
            className="ny-tile"
            aria-pressed={selected === i}
            aria-label={
              'Плитка ' +
              (i + 1) +
              (piece.axis === 'h' ? ', горизонтальная' : ', вертикальная')
            }
            style={{
              gridRow:
                Math.floor(piece.at / 4) +
                1 +
                ' / span ' +
                (piece.axis === 'v' ? 2 : 1),
              gridColumn:
                (piece.at % 4) + 1 + ' / span ' + (piece.axis === 'h' ? 2 : 1),
            }}
            onFocus={() => select(i)}
            onClick={() => select(i)}
            onPointerDown={(e) => {
              select(i)
              pointer.current = { x: e.clientX, y: e.clientY, index: i }
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerUp={(e) => release(e, i)}
            onPointerCancel={() => {
              pointer.current = null
            }}
            onKeyDown={(e) => {
              const keys =
                piece.axis === 'h'
                  ? ['ArrowLeft', 'ArrowRight']
                  : ['ArrowUp', 'ArrowDown']
              if (keys.includes(e.key)) {
                e.preventDefault()
                move(i, e.key === keys[0] ? -1 : 1)
              }
            }}
          >
            {piece.axis === 'v' ? <MoveVertical /> : <MoveHorizontal />}
          </button>
        ))}
        {opening.map((n) => (
          <span
            key={'mark' + n}
            className="ny-target-marker"
            aria-hidden="true"
            style={{ gridRow: 1 + Math.floor(n / 4), gridColumn: 1 + (n % 4) }}
          >
            <Star />
          </span>
        ))}
      </div>
    </WidgetFrame>
  )
}
