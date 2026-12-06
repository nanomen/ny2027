import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AudioLines, Hand, Mic, Pause, Play } from 'lucide-react'
import { WidgetFrame, useRound } from '../shared/WidgetFrame'
import type { GameWidgetProps } from '../shared/types'
import { openMicrophone, percentile, voiceRate, type Microphone } from './sound'
import { advance, court, gateNames, newArcade, serve } from './arcade'
import { ArcadeCourt } from './ArcadeCourt'
import './jericho.css'

type Phase =
  'choose' | 'permission' | 'quiet' | 'sample' | 'ready' | 'playing' | 'paused'
type Props = GameWidgetProps & { onOpenLetter?: () => void }
export function JerichoGame({ onResult, onClose, onOpenLetter }: Props) {
  const round = useRound(onResult)
  const [state, setState] = useState(newArcade)
  const game = useRef(state)
  const [phase, setPhase] = useState<Phase>('choose')
  const [voiceMode, setVoiceMode] = useState(false)
  const [notice, setNotice] = useState('')
  const [level, setLevel] = useState(0)
  const field = useRef<SVGSVGElement>(null)
  const target = useRef(court.width / 2)
  const keys = useRef(new Set<string>())
  const held = useRef(false),
    tapUntil = useRef(0)
  const request = useRef<AbortController | null>(null)
  const audio = useRef<Microphone | null>(null)
  const background = useRef(-80),
    voice = useRef(-28)
  function release() {
    keys.current.clear()
    held.current = false
    tapUntil.current = 0
  }
  function stopMicrophone() {
    request.current?.abort()
    request.current = null
    audio.current?.close()
    audio.current = null
  }
  function switchToButton() {
    stopMicrophone()
    setVoiceMode(false)
    setNotice('')
    setLevel(0)
    if (phase !== 'playing' && phase !== 'paused') setPhase('ready')
  }
  function choose(message = '') {
    stopMicrophone()
    setPhase('choose')
    setVoiceMode(false)
    setNotice(message)
    setLevel(0)
  }
  async function enableVoice() {
    choose()
    const controller = new AbortController()
    request.current = controller
    setVoiceMode(true)
    setPhase('permission')
    try {
      const mic = await openMicrophone(controller.signal)
      if (controller.signal.aborted) {
        mic.close()
        return
      }
      audio.current = mic
      setPhase('quiet')
    } catch {
      if (!controller.signal.aborted)
        choose('Микрофон недоступен. Можно играть кнопкой.')
    }
  }
  useEffect(() => {
    if (phase !== 'quiet' && phase !== 'sample') return
    const start = performance.now(),
      samples: number[] = []
    let frame = 0
    function listen(now: number) {
      if (document.hidden) return
      let db: number
      try {
        db = audio.current!.read()
      } catch {
        choose('Микрофон отключился. Можно играть кнопкой.')
        return
      }
      samples.push(db)
      setLevel(Math.max(0, Math.min(1, (db + 80) / 65)))
      if (now - start < (phase === 'quiet' ? 1000 : 2300)) {
        frame = requestAnimationFrame(listen)
        return
      }
      if (phase === 'quiet') {
        background.current = percentile(samples, 0.6)
        setPhase('sample')
        return
      }
      voice.current = percentile(samples, 0.9)
      if (voice.current < background.current + 6) {
        choose('Голос слился с фоном. Попробуй ещё раз или играй кнопкой.')
        return
      }
      setLevel(0)
      setPhase('ready')
    }
    frame = requestAnimationFrame(listen)
    return () => cancelAnimationFrame(frame)
  }, [phase])
  function focusField() {
    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }))
  }
  useEffect(() => {
    if (phase === 'ready') field.current?.focus({ preventScroll: true })
  }, [phase])
  function launch() {
    const next = serve(advance(game.current, 0, target.current, 0))
    game.current = next
    setState(next)
    setPhase('playing')
    setNotice('')
    focusField()
  }
  function pause() {
    release()
    setPhase('paused')
  }
  const hide = useEffectEvent(() => {
    if (round.result) return
    if (phase === 'playing' || phase === 'paused') {
      pause()
      if (voiceMode) {
        stopMicrophone()
        setVoiceMode(false)
        setNotice(
          'Игра на паузе. После возвращения трубу можно зарядить кнопкой.',
        )
      }
    } else if (voiceMode) choose()
  })
  useEffect(() => {
    function visibility() {
      if (document.hidden) hide()
    }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('blur', release)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('blur', release)
      stopMicrophone()
    }
  }, [])
  const tick = useEffectEvent((dt: number, now: number) => {
    const direction =
      Number(keys.current.has('ArrowRight')) -
      Number(keys.current.has('ArrowLeft'))
    if (direction)
      target.current = Math.min(
        court.width,
        Math.max(0, game.current.paddle + direction * dt * 380),
      )
    let signal = Number(
      held.current || keys.current.has('Space') || tapUntil.current > now,
    )
    if (voiceMode && game.current.phase === 'rally') {
      try {
        signal = voiceRate(
          audio.current!.read(),
          background.current,
          voice.current,
        )
      } catch {
        switchToButton()
        pause()
        setNotice(
          'Звук прервался. Продолжи с кнопкой, прогресс в игре сохранён.',
        )
        return
      }
    }
    const next = advance(game.current, dt, target.current, signal)
    game.current = next
    setState(next)
    if (next.phase === 'clear' || next.phase === 'over') {
      stopMicrophone()
      release()
      round.finish('won')
    }
  })
  useEffect(() => {
    if ((phase !== 'playing' && phase !== 'ready') || round.result) return
    let frame = 0,
      previous = performance.now()
    function play(now: number) {
      if (document.hidden) return
      tick(Math.min(0.05, Math.max(0, (now - previous) / 1000)), now)
      previous = now
      frame = requestAnimationFrame(play)
    }
    frame = requestAnimationFrame(play)
    return () => cancelAnimationFrame(frame)
  }, [phase, round.result])
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (
      (phase !== 'playing' && phase !== 'ready') ||
      round.result ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return
    const widget = field.current?.closest('.ny-widget')
    if (
      !widget ||
      !(event.target instanceof Node) ||
      !widget.contains(event.target)
    )
      return
    if (
      event.code !== 'ArrowLeft' &&
      event.code !== 'ArrowRight' &&
      event.code !== 'Space'
    )
      return
    // Keep normal keyboard activation for pause, resume and other buttons.
    if (
      event.code === 'Space' &&
      event.target instanceof Element &&
      event.target.closest('button')
    )
      return
    event.preventDefault()
    if (event.code === 'Space' && game.current.phase === 'serve') {
      if (!event.repeat) launch()
      return
    }
    keys.current.add(event.code)
  })
  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      handleKey(event)
    }
    function keyUp(event: KeyboardEvent) {
      keys.current.delete(event.code)
    }
    window.addEventListener('keydown', keyDown)
    window.addEventListener('keyup', keyUp)
    return () => {
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
    }
  }, [])
  function retry() {
    round.reset()
    release()
    choose()
    game.current = newArcade()
    target.current = game.current.paddle
    setState(game.current)
  }
  const rally = state.phase === 'rally'
  const running = phase === 'playing'
  const calibrated = phase === 'quiet' || phase === 'sample'
  const instructions: Record<Phase, string> = {
    choose:
      'Пробей три стены шаром. Труба заряжает удар по соседним кирпичам. Любой итог партии открывает письмо.',
    permission:
      'Разреши доступ к микрофону. Звук обрабатывается на устройстве.',
    quiet: 'Секунду побудь в тишине. Слушаем фон вокруг тебя.',
    sample: 'Скажи «шало-ом» обычным голосом, чтобы настроить трубу.',
    ready:
      'Води пальцем или мышью по полю либо нажимай ← →. Край платформы отправляет шар под углом.',
    playing: rally
      ? voiceMode
        ? 'Тихое «у-у-у» заряжает шар. Поймай бирюзовую капсулу, чтобы расширить платформу.'
        : '«Трубить» или пробел заряжает шар. Бирюзовая капсула расширяет платформу.'
      : 'Выбери место подачи и запусти шар. Золотой кирпич выдерживает два обычных удара.',
    paused: 'Мяч ждёт. Продолжай, когда будешь готов.',
  }
  const status =
    running || phase === 'paused' || phase === 'ready'
      ? `${state.gate + 1}/3 · ${gateNames[state.gate]}`
      : phase === 'quiet'
        ? 'Настройка · тишина'
        : phase === 'sample'
          ? 'Настройка · твой голос'
          : phase === 'permission'
            ? 'Подключаем микрофон'
            : 'Бонусный финал'
  return (
    <WidgetFrame
      title="Иерихон, держись!"
      theme="jericho"
      onClose={onClose}
      onContinue={onOpenLetter}
      continueLabel={onOpenLetter ? 'Открыть письмо' : undefined}
      instruction={notice || instructions[phase]}
      status={status}
      result={round.result}
      resultTitle={
        state.phase === 'clear' ? 'Ворота открыты!' : 'Последний отскок'
      }
      message={`Разбито кирпичей: ${state.broken}. Очки: ${state.score.toLocaleString('ru-RU')}. ${state.phase === 'clear' ? 'Все три стены пали!' : 'Партия завершена.'}`}
      retry={retry}
      controls={
        <div className="jericho-controls">
          {phase === 'choose' && (
            <>
              <button className="ny-button" onClick={enableVoice}>
                <Mic />
                Играть голосом
              </button>
              <button
                className="ny-link jericho-secondary"
                onClick={switchToButton}
              >
                <Hand />
                Трубить кнопкой
              </button>
            </>
          )}
          {(phase === 'ready' || (running && !rally)) && (
            <button className="ny-button" onClick={launch}>
              <Play />
              Подать шар
            </button>
          )}
          {running && rally && !voiceMode && (
            <button
              className="ny-button jericho-horn"
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.currentTarget.setPointerCapture(e.pointerId)
                held.current = true
                tapUntil.current = performance.now() + 300
              }}
              onPointerUp={() => (held.current = false)}
              onPointerCancel={() => (held.current = false)}
              onLostPointerCapture={() => (held.current = false)}
              onBlur={() => (held.current = false)}
              onKeyDown={(e) => {
                if (e.code === 'Space' || e.key === 'Enter') {
                  e.preventDefault()
                  held.current = true
                }
              }}
              onKeyUp={(e) => {
                if (e.code === 'Space' || e.key === 'Enter') {
                  e.preventDefault()
                  held.current = false
                }
              }}
              onClick={(e) => {
                if (e.detail === 0) tapUntil.current = performance.now() + 300
              }}
            >
              <AudioLines />
              Трубить
            </button>
          )}
          {running && (
            <button className="ny-link jericho-secondary" onClick={pause}>
              <Pause />
              Пауза
            </button>
          )}
          {phase === 'paused' && (
            <button
              className="ny-button"
              onClick={() => {
                setNotice('')
                setPhase('playing')
                focusField()
              }}
            >
              <Play />
              Продолжить
            </button>
          )}
          {voiceMode && (
            <button className="ny-link" onClick={switchToButton}>
              Перейти на кнопку
            </button>
          )}
        </div>
      }
    >
      <ArcadeCourt
        state={state}
        field={field}
        move={(x) => (target.current = x)}
        active={running || phase === 'ready'}
      />
      {(running || calibrated) && (
        <label className="jericho-charge">
          {calibrated
            ? 'Уровень звука'
            : state.charge === 1
              ? 'Сильный удар готов'
              : state.cooldown > 0
                ? 'Труба отдыхает'
                : 'Заряд трубы'}
          <progress max={1} value={calibrated ? level : state.charge} />
        </label>
      )}
    </WidgetFrame>
  )
}
