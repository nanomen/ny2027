import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { X, Sparkles } from 'lucide-react'
import { type GameResult, type GameWidgetProps } from './types'
import tokens from '../../design/tokens.json'
import './widgets.css'

const dimensions = tokens.layout.widget
function size(value: { $value: string }) {
  return parseFloat(value.$value)
}
type Props = GameWidgetProps & {
  title: string
  instruction: string
  theme: string
  status: string
  children: ReactNode
  onContinue?: () => void
  continueLabel?: string
  resultAction?: ReactNode
  resultTitle?: string
  controls?: ReactNode
  result: GameResult | null
  message: string
  retry: () => void
}
export function WidgetFrame({
  title,
  instruction,
  theme,
  status,
  children,
  controls,
  onContinue,
  continueLabel,
  resultAction,
  resultTitle,
  result,
  message,
  retry,
  onClose,
}: Omit<Props, 'onResult'>) {
  const frame = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = frame.current!
    function fit() {
      const { width, height } = element.getBoundingClientRect()
      const wide = width / height >= tokens.component.game.wideAtRatio.$value
      const baseW = size(wide ? dimensions.wideWidth : dimensions.portraitWidth)
      const baseH = size(
        wide ? dimensions.wideHeight : dimensions.portraitHeight,
      )
      const scale = Math.min(width / baseW, height / baseH)
      element.style.setProperty(
        '--ny-u',
        (100 * scale) / window.innerWidth + 'vw',
      )
      element.dataset.wide = String(wide)
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(element)
    window.addEventListener('resize', fit)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [])
  return (
    <div className={'ny-widget ny-theme-' + theme} ref={frame}>
      <section className="ny-stage" aria-label={title}>
        <header className="ny-stage-top">
          <span>{title}</span>
          {onClose && (
            <button
              className="ny-icon-button"
              onClick={onClose}
              aria-label="Закрыть игру"
            >
              <X />
            </button>
          )}
        </header>
        {result ? (
          <div className="ny-result" role="status">
            <Sparkles className="ny-result-icon" />
            <h2>
              {resultTitle ??
                (result === 'won' ? 'Получилось!' : 'Ещё одна попытка?')}
            </h2>
            <p>{message}</p>
            <div className="ny-actions">
              {result === 'won' && (onContinue || onClose) && (
                <button className="ny-button" onClick={onContinue ?? onClose}>
                  {continueLabel ?? 'Вернуться к маршруту'}
                </button>
              )}
              {resultAction}
              <button
                className={result === 'lost' ? 'ny-button' : 'ny-link'}
                onClick={retry}
              >
                Сыграть ещё раз
              </button>
            </div>
          </div>
        ) : (
          <div className="ny-play">
            <div className="ny-game-content">{children}</div>
            <div className="ny-game-notes">
              <span className="ny-counter" aria-live="polite">
                {status}
              </span>
              <p>{instruction}</p>
              {controls}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

export function useRound(onResult: GameWidgetProps['onResult']) {
  const [result, setResult] = useState<GameResult | null>(null)
  const reported = useRef(false)
  function finish(outcome: GameResult) {
    if (reported.current) return
    reported.current = true
    setResult(outcome)
    onResult(outcome)
  }
  function reset() {
    reported.current = false
    setResult(null)
  }
  return { result, finish, reset }
}
