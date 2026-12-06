import { useEffect, useEffectEvent, useReducer } from 'react'
import { BellRing, Moon, Play } from 'lucide-react'
import { WidgetFrame } from '../shared/WidgetFrame'
import type { GameWidgetProps } from '../shared/types'
import {
  initialWatch,
  mistakeLimit,
  outcome,
  updateWatch,
  wakeGoal,
} from './watch'
import awakeArt from '../../assets/eutychus.webp'
import asleepArt from '../../assets/eutychus-asleep.webp'
import './eutychus.css'

export function EutychusGame({ onResult, onClose }: GameWidgetProps) {
  const [watch, dispatch] = useReducer(updateWatch, initialWatch)
  const result = outcome(watch)
  const report = useEffectEvent(onResult)
  useEffect(() => {
    if (result) report(result)
  }, [result])

  useEffect(() => {
    if (watch.phase === 'ready') return
    function pauseIfHidden() {
      if (document.hidden) dispatch('pause')
    }
    document.addEventListener('visibilitychange', pauseIfHidden)
    pauseIfHidden()
    const waiting = watch.phase === 'awake'
    const timer = window.setTimeout(
      () => {
        dispatch(document.hidden ? 'pause' : waiting ? 'doze' : 'timeout')
      },
      waiting ? 1250 + Math.random() * 2200 : 1500,
    )
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', pauseIfHidden)
    }
  }, [watch.phase])

  const ready = watch.phase === 'ready'
  const asleep = watch.phase === 'asleep'
  function act() {
    dispatch(ready ? 'start' : 'call')
  }

  return (
    <WidgetFrame
      title="Евтих, не спи!"
      theme="eutychus"
      onClose={onClose}
      status={`Разбудили: ${watch.wakes} / ${wakeGoal} · Ошибки: ${watch.mistakes} / ${mistakeLimit}`}
      instruction="Когда Евтих закроет глаза, нажми на картинку или позови его кнопкой. Успей трижды. Между раундами можно передавать телефон по кругу."
      result={result}
      retry={() => dispatch('retry')}
      message={
        result === 'won'
          ? 'Три раза вовремя! Евтих улыбается и обещает дослушать до конца.'
          : 'Две ошибки. Присмотрись к глазам Евтиха и попробуй снова.'
      }
      controls={
        <button className="ny-button" onClick={act}>
          {ready ? <Play /> : <BellRing />}
          {ready
            ? watch.wakes + watch.mistakes === 0
              ? 'Начать раунд'
              : 'Следующий раунд'
            : 'Позвать Евтиха'}
        </button>
      }
    >
      <button
        type="button"
        className="ny-eutychus-scene"
        data-asleep={asleep}
        onClick={act}
        aria-label={
          ready ? 'Начать раунд по картинке' : 'Позвать Евтиха по картинке'
        }
      >
        <img src={awakeArt} alt="" />
        <img src={asleepArt} className="ny-eutychus-dream" alt="" />
        <span className="ny-eutychus-caption">
          {asleep ? (
            <>
              <Moon /> Задремал
            </>
          ) : ready ? (
            'Полночь в Троаде'
          ) : (
            'Слушает'
          )}
        </span>
      </button>
      <p className="ny-eutychus-hint" aria-live="polite">
        {watch.hint}
      </p>
    </WidgetFrame>
  )
}
