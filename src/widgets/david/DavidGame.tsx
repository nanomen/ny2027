import { useEffect, useRef, useState } from 'react'
import { Crosshair } from 'lucide-react'
import type { GameWidgetProps } from '../shared/types'
import { useRound, WidgetFrame } from '../shared/WidgetFrame'
import davidArt from '../../assets/david.webp'
const target = { from: 0.55, to: 0.79 }
export function DavidGame({ onResult, onClose }: GameWidgetProps) {
  const { result, finish, reset } = useRound(onResult)
  const [stones, setStones] = useState(5)
  const [round, setRound] = useState(0)
  const indicator = useRef<HTMLSpanElement>(null)
  const position = useRef(0)
  useEffect(() => {
    if (result) return
    const started = performance.now()
    let id = 0
    function tick(time: number) {
      const phase = ((time - started) / 1250) % 2
      position.current = phase <= 1 ? phase : 2 - phase
      indicator.current?.style.setProperty('left', position.current * 100 + '%')
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [result, round])
  function throwStone() {
    if (position.current >= target.from && position.current <= target.to) {
      finish('won')
      return
    }
    const left = stones - 1
    setStones(left)
    if (!left) finish('lost')
  }
  return (
    <WidgetFrame
      title="Давид и Голиаф"
      theme="david"
      instruction="Нажми «Бросить», когда белая метка окажется в золотой зоне."
      status={(stones < 5 ? 'Мимо! ' : '') + 'Камешки: ' + stones + ' / 5'}
      result={result}
      onClose={onClose}
      message={
        result === 'won'
          ? 'Меткий бросок! Великан повержен.'
          : 'Камешки закончились. В ручье найдётся ещё пять.'
      }
      retry={() => {
        setStones(5)
        setRound((r) => r + 1)
        reset()
      }}
      controls={
        <button className="ny-button" onClick={throwStone}>
          <Crosshair /> Бросить
        </button>
      }
    >
      <div className="ny-david-art">
        <img src={davidArt} alt="Давид и великан со щитом" />
      </div>
      <div className="ny-meter" aria-label="Шкала броска">
        <i
          style={{
            left: target.from * 100 + '%',
            width: (target.to - target.from) * 100 + '%',
          }}
        />
        <span ref={indicator} />
      </div>
    </WidgetFrame>
  )
}
