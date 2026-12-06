import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
  type CSSProperties,
} from 'react'
import { ChevronDown, Layers3, Pause, Play } from 'lucide-react'
import type { GameWidgetProps } from '../shared/types'
import { WidgetFrame } from '../shared/WidgetFrame'
import {
  cartPosition,
  cartInLane,
  delivered,
  initialShift,
  laneNames,
  tileGoal,
  updateShift,
} from './shift'
import './roof.css'

export function RoofGame({ onResult, onClose }: GameWidgetProps) {
  const [shift, dispatch] = useReducer(updateShift, initialShift)
  const [seconds, setSeconds] = useState(0)
  const elapsed = useRef(0)
  const cart = useRef<HTMLSpanElement>(null)
  const chutes = useRef<HTMLDivElement>(null)
  const site = useRef<HTMLDivElement>(null)
  const pointer = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const count = delivered(shift)
  const working = shift.phase === 'working'
  const lowering = shift.phase === 'lowering'
  const earned =
    lowering || shift.phase === 'won'
      ? 'won'
      : shift.phase === 'lost'
        ? 'lost'
        : null
  const report = useEffectEvent(onResult)
  useEffect(() => {
    if (earned) report(earned)
  }, [earned])
  useEffect(() => {
    if (!lowering) return
    const timer = setTimeout(() => dispatch({ type: 'landed' }), 1700)
    return () => clearTimeout(timer)
  }, [lowering])
  useLayoutEffect(() => {
    if (!working) return
    let previous = performance.now(),
      frame = 0,
      displayed = Math.floor(elapsed.current)
    let previousDock = -2
    function visibility() {
      if (document.hidden) dispatch({ type: 'pause' })
    }
    document.addEventListener('visibilitychange', visibility)
    visibility()
    function tick(now: number) {
      if (document.hidden) return
      elapsed.current += Math.max(0, now - previous) / 1000
      previous = now
      cart.current?.style.setProperty(
        'left',
        ((cartPosition(elapsed.current) + 0.5) * 100) / 3 + '%',
      )
      const nearest = Math.round(cartPosition(elapsed.current))
      const dock = cartInLane(nearest, elapsed.current) ? nearest : -1
      if (chutes.current && dock !== previousDock) {
        chutes.current.dataset.dock = String(dock)
        previousDock = dock
      }
      const whole = Math.floor(elapsed.current)
      if (whole !== displayed) {
        displayed = whole
        setSeconds(whole)
      }
      if (elapsed.current >= shift.deadline) {
        dispatch({ type: 'timeout', elapsed: elapsed.current })
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [working, shift.deadline])
  function release(
    e: PointerEvent<HTMLButtonElement>,
    lane: number,
    row: number,
  ) {
    const from = pointer.current
    pointer.current = null
    const rect = site.current?.getBoundingClientRect()
    if (
      !from ||
      !rect ||
      Math.hypot(e.clientX - from.x, e.clientY - from.y) < rect.width * 0.065
    )
      return
    swiped.current = true
    const chute = Math.max(
      0,
      Math.min(2, Math.floor((3 * (e.clientX - rect.left)) / rect.width)),
    )
    dispatch({ type: 'lift', lane, row, chute })
  }
  function retry() {
    elapsed.current = 0
    setSeconds(0)
    dispatch({ type: 'retry' })
  }
  const playable =
    shift.phase === 'working' ||
    shift.phase === 'ready' ||
    shift.phase === 'paused'
  const instruction = lowering
    ? 'Все четверо держат верёвки.'
    : 'Снимай золотые плитки. Нажми на стопку над тачкой. Три разом дают +2 с.'
  return (
    <WidgetFrame
      title="Снимите крышу!"
      theme="roof"
      onClose={onClose}
      status={`В тачке: ${count} / ${tileGoal}`}
      instruction={instruction}
      result={
        shift.phase === 'won' ? 'won' : shift.phase === 'lost' ? 'lost' : null
      }
      retry={retry}
      message={
        shift.phase === 'won'
          ? 'Носилки в доме! Вместе вы успели снять всю черепицу.'
          : `Время вышло. В тачке ${count} из ${tileGoal}. Собирай стопки, чтобы выиграть время.`
      }
      controls={
        playable && (
          <button
            className={working ? 'ny-link' : 'ny-button'}
            onClick={() => dispatch({ type: working ? 'pause' : 'start' })}
          >
            {working ? <Pause /> : <Play />}
            {working
              ? 'Пауза'
              : shift.phase === 'paused'
                ? 'Продолжить'
                : 'Начать смену'}
          </button>
        )
      }
    >
      <div className="roof-station">
        <div className="roof-worksite" ref={site}>
          <div className="roof-patch">
            {Array.from({ length: tileGoal }, (_, i) => {
              const lane = i % 3,
                row = Math.floor(i / 3)
              if (row >= shift.remaining[lane]) return null
              const free = row === shift.remaining[lane] - 1
              return (
                <button
                  key={i}
                  className="roof-shingle"
                  data-free={free}
                  disabled={!free || !working}
                  aria-label={`Снять плитку: ${laneNames[lane]}, ряд ${row + 1}`}
                  style={{ gridColumn: lane + 1, gridRow: row + 1 }}
                  onPointerDown={(e) => {
                    swiped.current = false
                    pointer.current = { x: e.clientX, y: e.clientY }
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }}
                  onPointerCancel={() => {
                    pointer.current = null
                    swiped.current = false
                  }}
                  onPointerUp={(e) => release(e, lane, row)}
                  onClick={(e) => {
                    if (!swiped.current || e.detail === 0)
                      dispatch({ type: 'lift', lane, row, chute: lane })
                    swiped.current = false
                  }}
                >
                  {free && <ChevronDown />}
                </button>
              )
            })}
            {lowering && (
              <div
                className="roof-lowering"
                aria-label="Друзья опускают носилки через открытый проём"
              >
                <span className="roof-rope" />
                <span className="roof-bed">
                  <i />
                </span>
              </div>
            )}
          </div>
          {shift.lastLift && working && (
            <i
              className="roof-flight"
              key={shift.lastLift.row + '-' + shift.lastLift.lane}
              aria-hidden="true"
              style={
                {
                  '--from-x': 22 + (55 * (shift.lastLift.lane + 0.5)) / 3 + '%',
                  '--from-y':
                    8.5 + (80.5 * (shift.lastLift.row + 0.5)) / 4 + '%',
                  '--to-x': ((shift.lastLift.chute + 0.5) * 100) / 3 + '%',
                } as CSSProperties
              }
            />
          )}
          {playable && (
            <span className="roof-clock" role="timer">
              {Math.max(0, shift.deadline - seconds)} с
            </span>
          )}
        </div>
        <div className="roof-chutes" ref={chutes}>
          {laneNames.map((name, lane) => (
            <button
              key={lane}
              disabled={!working || !shift.chutes[lane]}
              aria-label={`Передать: ${name}, плиток ${shift.chutes[lane]}`}
              onClick={() =>
                dispatch({ type: 'send', lane, elapsed: elapsed.current })
              }
            >
              <Layers3 />
              {shift.chutes[lane]}
            </button>
          ))}
        </div>
        <div className="roof-rail" aria-label="Движущаяся тачка">
          <span className="roof-cart" ref={cart}>
            <i />
          </span>
          {shift.lastLane !== null && (
            <span
              key={count}
              className="roof-delivery"
              style={{ left: ((shift.lastLane + 0.5) * 100) / 3 + '%' }}
              aria-hidden="true"
            />
          )}
        </div>
      </div>
      <p className="roof-hint" aria-live="polite">
        {shift.phase === 'paused' ? 'Смена на паузе.' : shift.hint}
      </p>
    </WidgetFrame>
  )
}
