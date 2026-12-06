import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Layers3 } from 'lucide-react'
import { useRound, WidgetFrame } from '../shared/WidgetFrame'
import type { GameWidgetProps } from '../shared/types'
import { floorGoal, foundation, placeTier, type Tier } from './stack'
import './babel.css'

function styleFor(tier: Tier, height: number): CSSProperties {
  return {
    left: tier.left + '%',
    width: tier.width + '%',
    bottom: 6 + 11 * height + '%',
  }
}

export function BabelGame({ onResult, onClose }: GameWidgetProps) {
  const { result, finish, reset } = useRound(onResult)
  const [tower, setTower] = useState<Tier[]>([foundation])
  const [hint, setHint] = useState('Строители ждут первый этаж.')
  const moving = useRef<HTMLDivElement>(null)
  const position = useRef(0)
  const top = tower[tower.length - 1]
  const built = tower.length - 1

  useLayoutEffect(() => {
    if (result) return
    let frame = 0
    const start = performance.now()
    const travel = 100 - top.width
    const legDuration = 1600 - built * 80
    function animate(now: number) {
      const phase = (Math.max(0, now - start) / legDuration) % 2
      const progress = phase <= 1 ? phase : 2 - phase
      position.current = (built % 2 === 0 ? progress : 1 - progress) * travel
      moving.current?.style.setProperty('left', position.current + '%')
      frame = requestAnimationFrame(animate)
    }
    animate(start)
    return () => cancelAnimationFrame(frame)
  }, [built, top.width, result])

  function place() {
    if (result) return
    const tier = placeTier(top, position.current)
    if (!tier) {
      finish('lost')
      return
    }
    setTower([...tower, tier])
    if (built + 1 === floorGoal) {
      finish('won')
      return
    }
    if (built + 1 === 5) setHint('«Выше!» — «Higher!» — «Plus haut!»')
    else
      setHint(
        tier.width === top.width
          ? 'Ровно по краю!'
          : 'Выступ откололся. Целься по верхнему этажу.',
      )
  }

  return (
    <WidgetFrame
      title="Вавилонская башня"
      theme="babel"
      onClose={onClose}
      status={`Этажи: ${built} / ${floorGoal}`}
      instruction="Уложи шесть этажей. Нажимай «Уложить», когда блок окажется над башней. Выступающий край отколется."
      result={result}
      retry={() => {
        setTower([foundation])
        setHint('Начинаем с фундамента.')
        reset()
      }}
      message={
        result === 'won'
          ? 'Шесть этажей! На стройке вперемешку слышны «Ура!» и «Hurrah!»'
          : 'Этаж прошёл мимо башни. Попробуй поставить его ближе к середине.'
      }
      controls={
        <button className="ny-button" onClick={place}>
          <Layers3 /> Уложить этаж
        </button>
      }
    >
      <div
        className="ny-babel-sky"
        role="img"
        aria-label={`На башне ${built} из ${floorGoal} этажей`}
      >
        {tower.map((tier, height) => (
          <div
            key={height}
            className="ny-babel-tier"
            style={styleFor(tier, height)}
          />
        ))}
        <div
          className="ny-babel-tier ny-babel-moving"
          ref={moving}
          style={styleFor({ left: 0, width: top.width }, tower.length)}
        />
      </div>
      <p className="ny-babel-hint" aria-live="polite">
        {hint}
      </p>
    </WidgetFrame>
  )
}
