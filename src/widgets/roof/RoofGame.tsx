import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useReducer,
  useRef,
  type CSSProperties,
} from 'react'
import { ArrowDown, Pointer } from 'lucide-react'
import tokens from '../../design/tokens.json'
import type { GameWidgetProps } from '../shared/types'
import { WidgetFrame } from '../shared/WidgetFrame'
import {
  initialShift,
  laneNames,
  rows,
  tileGoal,
  tilesRemoved,
  updateShift,
} from './shift'
import './roof.css'

export function RoofGame({ onResult, onClose }: GameWidgetProps) {
  const [shift, dispatch] = useReducer(updateShift, initialShift)
  const patch = useRef<HTMLDivElement>(null)
  const lowerButton = useRef<HTMLButtonElement>(null)
  const keyboardLift = useRef(false)
  const count = tilesRemoved(shift)
  const { phase, lastLift } = shift
  const lowering = phase === 'lowering'
  const report = useEffectEvent(onResult)

  useLayoutEffect(() => {
    if (!keyboardLift.current) return
    keyboardLift.current = false
    const next =
      patch.current?.querySelector<HTMLButtonElement>('button:enabled')
    const target = next ?? lowerButton.current
    target?.focus()
  }, [count])

  useEffect(() => {
    if (!lowering) return
    report('won')
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : parseFloat(tokens.component.roof.lowerTime.$value)
    const timer = window.setTimeout(() => dispatch({ type: 'landed' }), delay)
    return () => window.clearTimeout(timer)
  }, [lowering])

  const instruction =
    phase === 'open'
      ? 'Проём готов! Помоги друзьям опустить носилки.'
      : lowering
        ? 'Друзья спускают носилки к Иисусу…'
        : 'Нажимай на золотые плитки со значком руки, чтобы открыть проём.'

  return (
    <WidgetFrame
      title="Снимите крышу!"
      theme="roof"
      onClose={onClose}
      status={`Снято плиток: ${count} из ${tileGoal}`}
      instruction={instruction}
      result={phase === 'won' ? 'won' : null}
      retry={() => dispatch({ type: 'retry' })}
      resultTitle="Носилки в доме!"
      message="Друзья опустили носилки через крышу. Теперь их друг рядом с Иисусом."
      controls={
        phase === 'open' && (
          <button
            className="ny-button"
            ref={lowerButton}
            onClick={() => dispatch({ type: 'lower' })}
          >
            <ArrowDown aria-hidden="true" /> Опустить носилки
          </button>
        )
      }
    >
      <div
        className="roof-station"
        style={
          { '--cart-column': (lastLift?.lane ?? 1) + 0.5 } as CSSProperties
        }
      >
        <div className="roof-worksite">
          <div
            className="roof-patch"
            ref={patch}
            role="group"
            aria-label="Черепица"
          >
            {Array.from({ length: tileGoal }, (_, i) => {
              const lane = i % laneNames.length
              const row = Math.floor(i / laneNames.length)
              if (row >= shift.remaining[lane]) return null
              const free = row === shift.remaining[lane] - 1
              return (
                <button
                  key={i}
                  className="roof-shingle"
                  disabled={!free}
                  aria-label={`Снять плитку ${laneNames[lane]}, ряд ${row + 1}`}
                  style={{ gridColumn: lane + 1, gridRow: row + 1 }}
                  onClick={(event) => {
                    keyboardLift.current = event.detail === 0
                    dispatch({ type: 'lift', lane, row })
                  }}
                >
                  {free && <Pointer aria-hidden="true" />}
                </button>
              )
            })}
            {lastLift && !lowering && (
              <i
                key={count}
                className="roof-flight"
                aria-hidden="true"
                style={{
                  left: ((lastLift.lane + 0.5) * 100) / laneNames.length + '%',
                  top: ((lastLift.row + 0.5) * 100) / rows + '%',
                }}
              />
            )}
            {(phase === 'open' || lowering) && (
              <div
                className="roof-stretcher"
                data-lowering={lowering}
                aria-hidden="true"
              >
                <span className="roof-rope" />
                <span className="roof-bed">
                  <i />
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="roof-rail" aria-hidden="true">
          <span className="roof-cart">
            <i />
          </span>
        </div>
      </div>
    </WidgetFrame>
  )
}
