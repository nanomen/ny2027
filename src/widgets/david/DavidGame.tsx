import {
  useEffect,
  useEffectEvent,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { Check, Send } from 'lucide-react'
import type { GameWidgetProps } from '../shared/types'
import { WidgetFrame } from '../shared/WidgetFrame'
import {
  arcPath,
  initialRound,
  play,
  pointAt,
  planShot,
  recommendedPower,
  winningAngles,
  settings,
  valley,
  type Round,
  type Step,
} from './throw'
import valleyArt from '../../assets/david-valley.webp'
import './david.css'

const hints = {
  short: 'Недолёт. Попробуй больше силы.',
  low: 'Камешек прошёл ниже отметки.',
  high: 'Камешек пролетел выше отметки.',
  hit: 'Прямо в лоб!',
}
function Valley({ round, progress }: { round: Round; progress: number }) {
  const { hand, forehead } = valley,
    { phase, power, angle, shot } = round
  const preview = phase === 'angle' ? planShot(power, angle) : null
  const flying = phase === 'flight' && shot
  const t = flying ? shot.end * progress : 0
  const stone = flying ? pointAt(shot, t) : hand
  return (
    <svg
      className="david-valley"
      viewBox={`0 0 ${valley.width} ${valley.height}`}
      role="img"
      aria-label="Слева Давид, справа Голиаф. Великан наклонился к Давиду и хохочет. Пунктирный круг отмечает его лоб."
    >
      <image href={valleyArt} width={valley.width} height={valley.height} />
      <g
        className="david-target"
        transform={`translate(${forehead.x} ${forehead.y})`}
      >
        <circle r={forehead.radius} strokeDasharray="3 4" />
      </g>
      {!flying && shot && (
        <path className="david-previous" d={arcPath(shot, shot.end)} />
      )}
      {preview && (
        <path
          className="david-preview"
          data-hit={preview.outcome === 'hit'}
          d={arcPath(preview, preview.end)}
        />
      )}
      {flying && <path className="david-trail" d={arcPath(shot, t)} />}
      <circle className="david-stone" cx={stone.x} cy={stone.y} r="3.6" />
      {flying && progress === 1 && (
        <circle
          className="david-impact"
          cx={stone.x}
          cy={stone.y}
          r={shot.outcome === 'hit' ? 11 : 7}
        />
      )}
    </svg>
  )
}

export function DavidGame({ onResult, onClose }: GameWidgetProps) {
  const [round, dispatch] = useReducer(play, initialRound)
  const [progress, setProgress] = useState(0)
  const pointer = useRef<number | null>(null)
  const { phase, manual, stones, shot } = round
  const step: Step = phase === 'power' ? 'power' : 'angle'
  const aiming = phase === 'power' || phase === 'angle'
  const value = round[step],
    { min, max } = settings[step]
  const selectingAngle = phase === 'angle'
  const band = useMemo(
    () => (selectingAngle ? winningAngles(round.power) : recommendedPower),
    [selectingAngle, round.power],
  )
  const degreeHint =
    band &&
    (band.min === band.max ? `${band.min}°` : `${band.min}–${band.max}°`)
  const report = useEffectEvent(onResult)
  useEffect(() => {
    if (phase === 'won' || phase === 'lost') report(phase)
  }, [phase])
  const readDial = useEffectEvent(() => round[step])
  useEffect(() => {
    if (
      !aiming ||
      manual ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    let position = (readDial() - min) / (max - min),
      previous = performance.now(),
      frame = 0
    function sweep(now: number) {
      const dt = document.hidden ? 0 : Math.min(now - previous, 50)
      previous = now
      position = (position + dt / 1800) % 2
      const fraction = position <= 1 ? position : 2 - position
      dispatch({ type: 'move', step, value: min + fraction * (max - min) })
      frame = requestAnimationFrame(sweep)
    }
    frame = requestAnimationFrame(sweep)
    return () => cancelAnimationFrame(frame)
  }, [aiming, manual, step, min, max])
  useEffect(() => {
    if (phase !== 'flight' || !shot) return
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches
      ? 0
      : 680 + shot.end * 480
    let elapsed = 0,
      previous = performance.now(),
      frame = 0
    function animate(now: number) {
      if (!document.hidden) elapsed += Math.min(now - previous, 64)
      previous = now
      setProgress(duration ? Math.min(1, elapsed / duration) : 1)
      if (elapsed >= duration + 360) {
        dispatch({ type: 'land' })
        return
      }
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [phase, shot])
  function select(chosen: number) {
    if (!aiming) return
    pointer.current = null
    if (step === 'angle') setProgress(0)
    dispatch({ type: 'choose', step, value: chosen })
  }
  return (
    <WidgetFrame
      title="Давид и Голиаф"
      theme="david"
      onClose={onClose}
      status={`Камешки: ${stones} / 5${phase === 'angle' || phase === 'flight' ? ` · Сила ${round.power}%` : ''}`}
      instruction={
        phase === 'flight'
          ? progress === 1 && shot
            ? hints[shot.outcome]
            : 'Камешек в полёте…'
          : phase === 'angle'
            ? band
              ? `Подходит угол ${degreeHint}. Коснись зелёной полосы или останови на ней метку кнопкой.`
              : 'При такой силе камешек не долетит до отметки. Можно изменить силу и сохранить камешек.'
            : `${shot ? hints[shot.outcome] : 'Цель — лоб Голиафа.'} Выбери силу ${recommendedPower.min}–${recommendedPower.max}% на зелёной полосе.`
      }
      result={phase === 'won' || phase === 'lost' ? phase : null}
      resultTitle={phase === 'won' ? 'Прямо в лоб!' : undefined}
      message={
        phase === 'won'
          ? 'Голиаф перестал смеяться. Давид победил великана одним камешком!'
          : 'Камешки закончились. В ручье найдётся ещё пять.'
      }
      retry={() => {
        pointer.current = null
        setProgress(0)
        dispatch({ type: 'retry' })
      }}
      controls={
        <div className="ny-actions">
          <button
            type="button"
            className="ny-button"
            aria-disabled={!aiming}
            onKeyDown={(e) => {
              if (e.repeat && (e.key === 'Enter' || e.key === ' '))
                e.preventDefault()
            }}
            onClick={() => select(value)}
          >
            {phase === 'power' ? <Check /> : <Send />}
            {phase === 'power'
              ? 'Зафиксировать силу'
              : phase === 'angle'
                ? 'Бросить'
                : 'В полёте…'}
          </button>
          {selectingAngle && (
            <button
              className="ny-link"
              type="button"
              onClick={() => dispatch({ type: 'reselectPower' })}
            >
              Изменить силу
            </button>
          )}
        </div>
      }
    >
      <Valley round={round} progress={progress} />
      <div className="david-dial" data-phase={phase}>
        <label>
          <span className="david-readout">
            <span>{step === 'power' ? '1 из 2 · Сила' : '2 из 2 · Угол'}</span>
            <b>
              {value}
              {step === 'power' ? '%' : '°'}
            </b>
          </span>
          <span
            className="david-slider"
            style={
              {
                '--david-fill': ((value - min) / (max - min)) * 100 + '%',
              } as CSSProperties
            }
          >
            <span className="david-rail" aria-hidden="true">
              {aiming && band && (
                <span
                  className="david-band"
                  style={{
                    left:
                      100 * Math.max(0, (band.min - min - 0.5) / (max - min)) +
                      '%',
                    right:
                      100 * Math.max(0, (max - band.max - 0.5) / (max - min)) +
                      '%',
                  }}
                />
              )}
            </span>
            <input
              type="range"
              aria-disabled={!aiming}
              aria-label={step === 'power' ? 'Сила броска' : 'Угол броска'}
              aria-valuetext={`${value}${step === 'power' ? '%' : '°'}`}
              min={min}
              max={max}
              value={value}
              onChange={(e) =>
                dispatch({
                  type: 'move',
                  step,
                  value: e.currentTarget.valueAsNumber,
                  manual: true,
                })
              }
              onPointerDown={(e) => {
                if (!aiming || e.button !== 0 || !e.isPrimary) return
                pointer.current = e.pointerId
                e.currentTarget.setPointerCapture(e.pointerId)
                dispatch({ type: 'move', step, value, manual: true })
              }}
              onPointerUp={(e) => {
                if (pointer.current === e.pointerId)
                  select(e.currentTarget.valueAsNumber)
              }}
              onPointerCancel={() => {
                pointer.current = null
              }}
              onLostPointerCapture={() => {
                pointer.current = null
              }}
              onKeyDown={(e) => {
                if (!aiming) {
                  if (e.key !== 'Tab' && e.key !== 'Escape') e.preventDefault()
                  return
                }
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  if (!e.repeat) select(e.currentTarget.valueAsNumber)
                }
              }}
            />
          </span>
        </label>
      </div>
    </WidgetFrame>
  )
}
