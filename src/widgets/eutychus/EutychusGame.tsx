import { useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowUpLeft,
  ArrowUpRight,
  Pause,
  Play,
} from 'lucide-react'
import { WidgetFrame } from '../shared/WidgetFrame'
import type { GameWidgetProps } from '../shared/types'
import {
  catchGoal,
  catchTempo,
  lanes,
  missLimit,
  newRound,
  settle,
  type CatchRound,
  type Lane,
} from './catch'
import { Courtyard } from './Courtyard'
import './eutychus.css'

const pads = [
  { icon: ArrowUpLeft, key: 'Q', name: 'Слева сверху' },
  { icon: ArrowUpRight, key: 'E', name: 'Справа сверху' },
  { icon: ArrowDownLeft, key: 'A', name: 'Слева снизу' },
  { icon: ArrowDownRight, key: 'D', name: 'Справа снизу' },
]
export function EutychusGame({ onResult, onClose }: GameWidgetProps) {
  const [round, setRound] = useState<CatchRound | null>(null)
  const [playing, setPlaying] = useState(false)
  const [lane, setLane] = useState<Lane>('upper-left')
  const [time, setTime] = useState(0)
  const elapsed = useRef(0)
  const result = round?.result ?? null
  const report = useEffectEvent(onResult)
  useEffect(() => {
    if (result) report(result)
  }, [result])
  const tick = useEffectEvent((dt: number) => {
    if (!round) return
    elapsed.current += Math.min(dt, 100) * catchTempo(round.next)
    setTime(elapsed.current)
    setRound(settle(round, elapsed.current, lane))
  })
  useEffect(() => {
    if (!playing || result) return
    let frame = 0,
      previous = performance.now()
    function paint(now: number) {
      if (document.hidden) {
        setPlaying(false)
        return
      }
      if (now - previous >= 24) {
        tick(now - previous)
        previous = now
      }
      frame = requestAnimationFrame(paint)
    }
    function visibility() {
      if (document.hidden) setPlaying(false)
    }
    function key(event: KeyboardEvent) {
      if (event.ctrlKey || event.altKey || event.metaKey) return
      const index = pads.findIndex((pad) => event.code === 'Key' + pad.key)
      if (index < 0) return
      event.preventDefault()
      setLane(lanes[index])
    }
    frame = requestAnimationFrame(paint)
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [playing, result])
  function start() {
    elapsed.current = 0
    setTime(0)
    setLane('upper-left')
    setRound(newRound())
    setPlaying(true)
  }

  return (
    <WidgetFrame
      title="Лови Евтиха!"
      theme="eutychus"
      onClose={onClose}
      status={`Поймано ${round?.caught ?? 0} из ${catchGoal} · Промахи ${round?.missed ?? 0} из ${missLimit} · Темп ×${catchTempo(round?.next ?? 0).toLocaleString('ru-RU')}`}
      instruction={
        round
          ? 'Подставь плащ под ближайшего Евтиха. Выбери одно из четырёх окон.'
          : 'Евтих задремал у окна. Подставь плащ восемь раз! С каждым прыжком темп растёт.'
      }
      result={result}
      retry={start}
      resultTitle={result === 'won' ? 'Восемь раз в плащ!' : undefined}
      message={
        result === 'won'
          ? 'Евтих в надёжных руках. Теперь можно и дослушать Павла.'
          : `Поймано ${round?.caught} из ${catchGoal}. В следующий раз следи за тем, кто ближе к плащу.`
      }
      controls={
        round ? (
          <>
            <div
              className="catch-pads"
              role="group"
              aria-label="Положение ловца"
            >
              {pads.map(({ key, name, icon: Icon }, i) => (
                <button
                  key={key}
                  type="button"
                  disabled={!playing}
                  aria-label={name}
                  aria-pressed={lane === lanes[i]}
                  onPointerDown={(e) => {
                    if (e.button === 0) setLane(lanes[i])
                  }}
                  onClick={() => setLane(lanes[i])}
                >
                  <Icon />
                  <span>{name}</span>
                  <kbd>{key}</kbd>
                </button>
              ))}
            </div>
            <button
              className="ny-link catch-pause"
              onClick={() => setPlaying(!playing)}
            >
              {playing ? <Pause /> : <Play />}
              {playing ? 'Пауза' : 'Продолжить'}
            </button>
          </>
        ) : (
          <button className="ny-button" onClick={start}>
            <Play />
            Начать ловить
          </button>
        )
      }
    >
      <Courtyard round={round} time={time} lane={lane} />
      <span className="catch-call" aria-live="polite" aria-atomic="true">
        {round &&
          !result &&
          time >= round.falls[round.next].start &&
          pads[lanes.indexOf(round.falls[round.next].lane)].name}
      </span>
    </WidgetFrame>
  )
}
