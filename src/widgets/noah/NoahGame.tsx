import { useEffect, useState } from 'react'
import { Bird, Cat, Dog, Rabbit, Snail, Turtle, Waves } from 'lucide-react'
import { useRound, WidgetFrame } from '../shared/WidgetFrame'
import type { GameWidgetProps } from '../shared/types'
const animals = [
  { label: 'Кот', Icon: Cat },
  { label: 'Пёс', Icon: Dog },
  { label: 'Кролик', Icon: Rabbit },
  { label: 'Голубь', Icon: Bird },
  { label: 'Улитка', Icon: Snail },
  { label: 'Черепаха', Icon: Turtle },
]
function shuffle() {
  const deck = [...animals.keys(), ...animals.keys()]
  for (let end = deck.length - 1; end > 0; end--) {
    const index = Math.floor(Math.random() * (end + 1))
    ;[deck[end], deck[index]] = [deck[index], deck[end]]
  }
  return deck
}
const limit = 18
export function NoahGame({ onResult, onClose }: GameWidgetProps) {
  const { result, finish, reset } = useRound(onResult)
  const [deck, setDeck] = useState(shuffle)
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<number[]>([])
  const [turns, setTurns] = useState(0)
  useEffect(() => {
    if (open.length !== 2) return
    const timer = window.setTimeout(() => setOpen([]), 950)
    return () => window.clearTimeout(timer)
  }, [open])
  function pick(index: number) {
    if (
      result ||
      open.length === 2 ||
      open.includes(index) ||
      matched.includes(deck[index])
    )
      return
    if (!open.length) {
      setOpen([index])
      return
    }
    const nextTurn = turns + 1
    setTurns(nextTurn)
    if (deck[open[0]] === deck[index]) {
      const pairs = [...matched, deck[index]]
      setMatched(pairs)
      setOpen([])
      if (pairs.length === animals.length) {
        finish('won')
        return
      }
    } else setOpen([...open, index])
    if (nextTurn === limit) finish('lost')
  }
  return (
    <WidgetFrame
      title="Пара для ковчега"
      theme="noah"
      instruction="Открывай по две карточки. Собери шесть пар за 18 ходов."
      status={'Пары: ' + matched.length + ' / 6 · Ходы: ' + turns + ' / 18'}
      result={result}
      onClose={onClose}
      message={
        result === 'won'
          ? 'Все на борту! Пары собрались за ' + turns + ' ходов.'
          : 'Ещё одна посадка на ковчег начинается с новой колоды.'
      }
      retry={() => {
        setDeck(shuffle())
        setMatched([])
        setOpen([])
        setTurns(0)
        reset()
      }}
    >
      <div className="ny-memory">
        {deck.map((animal, index) => {
          const done = matched.includes(animal)
          const shown = open.includes(index) || done
          const { Icon, label } = animals[animal]
          return (
            <button
              key={index}
              className={
                'ny-memory-card' +
                (shown ? ' shown' : '') +
                (done ? ' matched' : '')
              }
              aria-label={
                shown
                  ? label + (done ? ', пара найдена' : '')
                  : 'Закрытая карта ' + (index + 1)
              }
              aria-disabled={done || open.includes(index) || open.length === 2}
              onClick={() => pick(index)}
            >
              {shown ? (
                <>
                  <Icon />
                  <small>{label}</small>
                </>
              ) : (
                <Waves />
              )}
            </button>
          )
        })}
      </div>
    </WidgetFrame>
  )
}
