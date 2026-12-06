import { useLayoutEffect, useRef, useState } from 'react'
import { Flag, Layers3 } from 'lucide-react'
import { WidgetFrame } from '../shared/WidgetFrame'
import type { GameWidgetProps } from '../shared/types'
import {
  axisFor,
  dropTier,
  floorGoal,
  foundation,
  windFor,
  type Tier,
} from './stack'
import './babel.css'

function point(x: number, z: number, level: number) {
  return [160 + (x - z) * 1.45, 156 + (x + z - 100) * 0.5 - level * 11]
}
function corners({ x, z, width, depth }: Tier, level: number) {
  return [
    point(x, z, level),
    point(x + width, z, level),
    point(x + width, z + depth, level),
    point(x, z + depth, level),
  ]
}
function Block({ tier, level }: { tier: Tier; level: number }) {
  const top = corners(tier, level + 1)
  const base = corners(tier, level)
  return (
    <>
      <polygon
        className="babel-wall-left"
        points={[top[3], top[2], base[2], base[3]].join(' ')}
      />
      <polygon
        className="babel-wall-right"
        points={[top[2], top[1], base[1], base[2]].join(' ')}
      />
      <polygon className="babel-slab" points={top.join(' ')} />
      {[0.25, 0.5, 0.75].map((fraction) => (
        <line
          key={fraction}
          className="babel-joint"
          x1={top[3][0] + (top[2][0] - top[3][0]) * fraction}
          x2={top[3][0] + (top[2][0] - top[3][0]) * fraction}
          y1={top[3][1] + (top[2][1] - top[3][1]) * fraction + 2}
          y2={base[3][1] + (base[2][1] - base[3][1]) * fraction - 1}
        />
      ))}
    </>
  )
}

type BabelProps = GameWidgetProps & {
  initialBest?: number
  onBestChange?: (height: number) => void
}
type Phase = 'building' | 'milestone' | 'record' | 'miss'

export function BabelGame({
  onResult,
  onClose,
  initialBest = 0,
  onBestChange,
}: BabelProps) {
  const [phase, setPhase] = useState<Phase>('building')
  const [tower, setTower] = useState<Tier[]>([foundation])
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(initialBest)
  const [hint, setHint] = useState('Совмести тень блока с верхом башни.')
  const moving = useRef<SVGGElement>(null)
  const shadow = useRef<SVGPolygonElement>(null)
  const landing = useRef(0)
  const built = tower.length - 1
  const floor = built + 1
  const axis = axisFor(floor)
  const wind = windFor(floor)
  const top = tower[built]
  const playing = phase === 'building' || phase === 'record'
  const camera = Math.max(0, built - 5)
  const screenWind = axis === 'x' ? wind : -wind

  useLayoutEffect(() => {
    if (!playing) return
    const extent = axis === 'x' ? top.width : top.depth
    const travel = 100 - extent
    const duration = Math.max(640, 1630 - built * 85)
    let elapsed = 0,
      previous = performance.now(),
      frame = 0
    function paint(now: number) {
      if (!document.hidden) elapsed += Math.min(80, Math.max(0, now - previous))
      previous = now
      const phase = (elapsed / duration) % 2
      const fraction = phase <= 1 ? phase : 2 - phase
      const origin = (built % 2 === 0 ? fraction : 1 - fraction) * travel
      landing.current = origin + wind
      const dx = axis === 'x' ? 1.45 : -1.45
      const offset = origin - top[axis]
      moving.current?.setAttribute(
        'transform',
        `translate(${offset * dx} ${offset * 0.5 - 8})`,
      )
      shadow.current?.setAttribute(
        'transform',
        `translate(${(offset + wind) * dx} ${(offset + wind) * 0.5})`,
      )
      frame = requestAnimationFrame(paint)
    }
    paint(previous)
    return () => cancelAnimationFrame(frame)
  }, [playing, axis, top, built, wind])

  function place() {
    if (!playing) return
    const placed = dropTier(top, axis, landing.current, streak)
    if (!placed) {
      setPhase('miss')
      if (phase === 'building') onResult('lost')
      return
    }
    setTower([...tower, placed.tier])
    setStreak(placed.streak)
    if (floor > best) {
      setBest(floor)
      onBestChange?.(floor)
    }
    if (floor === floorGoal) {
      setPhase('milestone')
      onResult('won')
    }
    setHint(
      placed.recovered
        ? 'Два точно! Вернулся ряд кирпичей.'
        : placed.perfect
          ? placed.streak
            ? 'Точно! Ещё раз — и вернём ряд.'
            : 'Два точно! Основание полной ширины.'
          : 'Край откололся. Ориентируйся по тени.',
    )
  }
  function retry() {
    setPhase('building')
    setTower([foundation])
    setStreak(0)
    setHint('Новая башня. Целься по тени.')
  }
  const reachedGoal = built >= floorGoal
  return (
    <WidgetFrame
      title="Вавилонская башня"
      theme="babel"
      onClose={onClose}
      status={`Этажи: ${built}${phase === 'record' ? '' : ' / ' + floorGoal} · Рекорд: ${best}`}
      instruction={
        wind
          ? 'Ветер сносит груз к флажку. Укладывай по пунктирной тени. Два точных попадания вернут ряд кирпичей.'
          : floor >= 3
            ? 'Теперь блоки заходят и из глубины. Совмести грань тени с гранью башни.'
            : 'Поставь восемь этажей. Нажми, когда тень совпадёт с верхом башни.'
      }
      result={playing ? null : reachedGoal ? 'won' : 'lost'}
      retry={retry}
      resultTitle={
        phase === 'milestone'
          ? 'Восемь этажей!'
          : phase === 'miss' && reachedGoal
            ? 'Башня достроена!'
            : undefined
      }
      resultAction={
        phase === 'milestone' && (
          <button className="ny-link" onClick={() => setPhase('record')}>
            Строить на рекорд
          </button>
        )
      }
      message={
        phase === 'milestone'
          ? 'Этап пройден. Можно вернуться к друзьям или строить выше.'
          : `Этаж прошёл мимо. Построено: ${built}. Личный рекорд: ${best}.`
      }
      controls={
        <button className="ny-button" onClick={place}>
          <Layers3 /> Уложить этаж
        </button>
      }
    >
      <div className="ny-babel-sky">
        <svg
          viewBox="0 0 320 196"
          role="img"
          aria-label={`Изометрическая башня, этажей: ${built}`}
        >
          {tower.slice(Math.max(0, built - 11)).map((tier, i) => {
            const height = Math.max(0, built - 11) + i
            return (
              <g key={height}>
                <Block tier={tier} level={height - camera} />
              </g>
            )
          })}
          <polygon
            className="babel-shadow"
            points={corners(top, built - camera + 1).join(' ')}
            ref={shadow}
          />
          <g className="babel-moving" ref={moving}>
            <Block tier={top} level={built - camera + 1} />
          </g>
        </svg>
        <span className="babel-weather">
          <Flag className={screenWind < 0 ? 'flag-left' : ''} />
          {wind ? 'Ветер ' + (screenWind > 0 ? '→' : '←') : 'Штиль'}
        </span>
      </div>
      <p className="ny-babel-hint" aria-live="polite">
        {hint}
      </p>
    </WidgetFrame>
  )
}
