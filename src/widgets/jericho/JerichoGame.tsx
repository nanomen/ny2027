import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AudioLines, Hand, Mic } from 'lucide-react'
import { WidgetFrame, useRound } from '../shared/WidgetFrame'
import type { GameWidgetProps } from '../shared/types'
import { Walls } from './Walls'
import {
  openMicrophone,
  percentile,
  roundMs,
  sections,
  voiceRate,
  wallCount,
  wallMs,
  type Microphone,
} from './sound'
import './jericho.css'

type Phase =
  | 'choose'
  | 'permission'
  | 'quiet'
  | 'sample'
  | 'ready'
  | 'playing'
  | 'reveal'
  | 'done'
type Mode = 'voice' | 'button'
type Props = GameWidgetProps & { onOpenLetter?: () => void }
const messageByPhase: Record<Phase, string> = {
  choose:
    'Семь секций стены и шесть секунд. Стены осыпаются даже от обычного голоса. Любой результат открывает письмо.',
  permission:
    'Браузер попросит доступ к микрофону. Звук обрабатывается на устройстве.',
  quiet: 'Побудь секунду в тишине. Слушаем фон вокруг тебя.',
  sample: 'Скажи «шало-ом» обычным голосом, чтобы настроить шкалу.',
  ready:
    'На выдохе протяни «у-у-у», как будто трубишь в рог. Можно делать паузы.',
  playing: 'Держи ровный звук. Громкости разговора достаточно.',
  reveal: 'Пыль оседает…',
  done: '',
}
export function JerichoGame({ onResult, onClose, onOpenLetter }: Props) {
  const { result, finish, reset } = useRound(onResult)
  const [phase, setPhase] = useState<Phase>('choose')
  const [mode, setMode] = useState<Mode>('button')
  const [notice, setNotice] = useState('')
  const [energy, setEnergy] = useState(0)
  const [remaining, setRemaining] = useState(roundMs)
  const [meter, setMeter] = useState(0)
  const audio = useRef<Microphone | null>(null)
  const request = useRef<AbortController | null>(null)
  const held = useRef(false)
  const tapBudget = useRef(0)
  const floor = useRef(-80),
    voice = useRef(-28)
  const total = useRef(0)
  function stopMicrophone() {
    request.current?.abort()
    request.current = null
    audio.current?.close()
    audio.current = null
  }
  function choose(note = '') {
    stopMicrophone()
    held.current = false
    tapBudget.current = 0
    total.current = 0
    setEnergy(0)
    setRemaining(roundMs)
    setMeter(0)
    setNotice(note)
    setPhase('choose')
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) onHide()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stopMicrophone()
    }
  }, [])
  const onHide = useEffectEvent(() => {
    if (!result && phase !== 'choose' && phase !== 'reveal')
      choose('Раунд прерван. Можно начать снова.')
  })
  async function enableVoice() {
    choose()
    const controller = new AbortController()
    request.current = controller
    setMode('voice')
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
        choose(
          'Микрофон недоступен. Можно трубить кнопкой или попробовать ещё раз.',
        )
    }
  }
  function startButton() {
    choose()
    setMode('button')
    setPhase('ready')
  }
  const complete = useEffectEvent(() => finish('won'))
  useEffect(() => {
    if (phase === 'reveal') {
      const timer = window.setTimeout(() => setPhase('done'), 750)
      return () => clearTimeout(timer)
    }
    if (phase !== 'quiet' && phase !== 'sample' && phase !== 'playing') return
    const start = performance.now()
    let previous = start,
      frame = 0
    const samples: number[] = []
    let loudFor = 0
    function paint(now: number) {
      if (document.hidden) return
      const duration =
        phase === 'quiet' ? 1000 : phase === 'sample' ? 2300 : roundMs
      const elapsed = Math.min(duration, Math.max(0, now - start))
      const dt = Math.max(0, start + elapsed - previous)
      if (dt < 24 && elapsed < duration) {
        frame = requestAnimationFrame(paint)
        return
      }
      previous = now
      let db = -100
      if (mode === 'voice') {
        try {
          db = audio.current!.read()
        } catch {
          choose(
            'Звук прервался. Можно подключить микрофон снова или трубить кнопкой.',
          )
          return
        }
      }
      if (phase === 'quiet' || phase === 'sample') {
        samples.push(db)
        setMeter(Math.max(0, Math.min(1, (db + 80) / 65)))
        if (elapsed >= duration) {
          if (phase === 'quiet') {
            floor.current = percentile(samples, 0.6)
            setPhase('sample')
          } else {
            voice.current = percentile(samples, 0.9)
            if (voice.current < floor.current + 6) {
              choose(
                'Голос слился с фоном. Попробуй ещё раз или перейди на кнопку.',
              )
              return
            }
            setMeter(0)
            setPhase('ready')
          }
          return
        }
      } else {
        // A short tap sustains the horn briefly. Multiple taps never exceed a held note.
        const activeMs =
          mode === 'voice'
            ? dt * voiceRate(db, floor.current, voice.current)
            : held.current
              ? dt
              : Math.min(tapBudget.current, dt)
        tapBudget.current = Math.max(0, tapBudget.current - dt)
        if (mode === 'voice') {
          loudFor = Math.max(
            0,
            Math.min(700, loudFor + (db > voice.current + 6 ? dt : -dt)),
          )
          setNotice(
            loudFor > 350
              ? 'Можно чуть тише. Стены уже осыпаются с полной скоростью.'
              : '',
          )
          setMeter(Math.min(1, Math.max(0, (db - voice.current + 12) / 12)))
        } else setMeter(activeMs / dt)
        total.current = Math.min(wallMs * sections, total.current + activeMs)
        setEnergy(total.current)
        setRemaining(duration - elapsed)
        if (elapsed >= duration) {
          stopMicrophone()
          held.current = false
          setMeter(0)
          setNotice('')
          setPhase('reveal')
          complete()
          return
        }
      }
      frame = requestAnimationFrame(paint)
    }
    frame = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(frame)
  }, [phase, mode])
  function press() {
    held.current = true
    tapBudget.current = 180
  }
  function release() {
    held.current = false
  }
  function retry() {
    reset()
    choose()
  }
  const count = wallCount(energy)
  const buttonMode = mode === 'button'
  const controls =
    phase === 'choose' ? (
      <>
        <button className="ny-button" onClick={enableVoice}>
          <Mic />
          Играть голосом
        </button>
        <button className="ny-link jericho-secondary" onClick={startButton}>
          <Hand />
          Трубить кнопкой
        </button>
      </>
    ) : phase === 'ready' ? (
      <button className="ny-button" onClick={() => setPhase('playing')}>
        <AudioLines />
        Начать раунд
      </button>
    ) : phase === 'playing' && buttonMode ? (
      <button
        className="ny-button jericho-horn"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          press()
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onBlur={release}
        onKeyDown={(e) => {
          if (e.code === 'Space' || e.key === 'Enter') {
            e.preventDefault()
            if (!e.repeat) press()
          }
        }}
        onKeyUp={(e) => {
          if (e.code === 'Space' || e.key === 'Enter') {
            e.preventDefault()
            release()
          }
        }}
        onClick={(e) => {
          if (e.detail === 0) tapBudget.current = 180
        }}
      >
        <AudioLines />
        Трубить
      </button>
    ) : null

  return (
    <WidgetFrame
      title="Иерихон, держись!"
      theme="jericho"
      onClose={onClose}
      onContinue={onOpenLetter}
      continueLabel={onOpenLetter ? 'Открыть письмо' : undefined}
      instruction={
        notice ||
        (buttonMode && (phase === 'ready' || phase === 'playing')
          ? 'Удерживай «Трубить» или нажимай в ритм. С клавиатуры подойдёт пробел на кнопке.'
          : messageByPhase[phase])
      }
      status={
        phase === 'playing' || phase === 'reveal'
          ? `Стены ${count} из ${sections} · ${Math.ceil(remaining / 1000)} с`
          : phase === 'quiet'
            ? 'Настройка · тишина'
            : phase === 'sample'
              ? 'Настройка · твой голос'
              : phase === 'ready'
                ? 'Всё готово'
                : phase === 'permission'
                  ? 'Подключаем микрофон'
                  : 'Бонусный финал'
      }
      result={phase === 'done' ? result : null}
      resultTitle={count === sections ? 'Стены пали!' : 'Сигнал прозвучал!'}
      message={`Обрушилось секций: ${count} из ${sections}. ${count === sections ? 'Ослик тоже хочет попробовать.' : count >= 4 ? 'Шлем коменданта укатился за ворота.' : count > 0 ? 'Горшок на стене первым пустился в пляс.' : 'Ослик прислушался и навострил уши.'}`}
      retry={retry}
      controls={
        <div className="jericho-controls">
          {controls}
          {mode === 'voice' && !['choose', 'reveal'].includes(phase) && (
            <button className="ny-link" onClick={startButton}>
              Перейти на кнопку
            </button>
          )}
        </div>
      }
    >
      <Walls energy={energy} />
      <div className="jericho-gauge" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} data-on={i < Math.round(meter * 12)} />
        ))}
      </div>
    </WidgetFrame>
  )
}
