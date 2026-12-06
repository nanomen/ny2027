import { lazy, Suspense, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  Feather,
  Gamepad2,
  LockKeyhole,
  Mail,
  Map,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react'
import {
  games,
  isQuiz,
  quizzes,
  requiredCorrect,
  route,
  type GameId,
  type QuizId,
} from '../content/journey'
import { GameDialog } from './GameDialog'
import { Quiz } from './Quiz'
import { useJourney } from './useJourney'
const Letter = lazy(() => import('../content/Letter'))

const artFiles = import.meta.glob<string>('../assets/*.webp', {
  import: 'default',
  eager: true,
})
const art = (name: string) => artFiles['../assets/' + name + '.webp']

function Starburst({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={'starburst ' + className} />
}
function QuizArt({ second }: { second: boolean }) {
  const Symbol = second ? Feather : BookOpen
  return (
    <div
      className={'quiz-art ' + (second ? 'feather-art' : 'book-art')}
      aria-hidden="true"
    >
      <i className="orbit orbit-one" />
      <i className="orbit orbit-two" />
      <Starburst className="tiny-star first-star" />
      <Starburst className="tiny-star second-star" />
      <Symbol className="quiz-symbol" />
      <Starburst className="tiny-star third-star" />
    </div>
  )
}
export function App() {
  const journey = useJourney()
  return <JourneyPage key={journey.run} journey={journey} />
}

function JourneyPage({ journey }: { journey: ReturnType<typeof useJourney> }) {
  const { count, next, complete, unlocked, restart } = journey
  const resetDialog = useRef<HTMLDialogElement>(null)
  const [active, setActive] = useState<GameId | null>(null)
  const [quiz, setQuiz] = useState<QuizId | null>(null)
  const [opened, setOpened] = useState(false)
  const advanced = useRef(false)

  function closeGame() {
    setActive(null)
    if (!advanced.current) return
    advanced.current = false
    const destination = next ? 'stage-' + next : 'letter'
    requestAnimationFrame(() => {
      const card = document.getElementById(destination)
      card
        ?.querySelector<HTMLElement>('button:enabled')
        ?.focus({ preventScroll: true })
      card?.scrollIntoView({ block: 'nearest' })
    })
  }
  return (
    <>
      <header className="site-header">
        <div className="container header-row">
          <a className="brand" href="#top">
            <Starburst />
            Светлый путь
          </a>
          <nav aria-label="По странице">
            <a href="#route">
              <Map />
              Маршрут
            </a>
            <a href="#letter">
              <Mail />
              Открытка
            </a>
          </nav>
          <div className="journey-tools">
            <span
              className="header-progress"
              aria-label={'Пройдено ' + count + ' из ' + route.length}
            >
              <Star /> {count} из {route.length}
            </span>
            {count > 0 && (
              <button
                type="button"
                className="text-action restart-action"
                aria-haspopup="dialog"
                onClick={() => resetDialog.current?.showModal()}
              >
                <RotateCcw aria-hidden="true" /> Начать заново
              </button>
            )}
          </div>
        </div>
      </header>
      <dialog
        ref={resetDialog}
        className="restart-dialog"
        aria-labelledby="restart-title"
        aria-describedby="restart-details"
      >
        <h2 id="restart-title">Начать путь заново?</h2>
        <p id="restart-details">
          Результаты игр и квизов в этом браузере сбросятся вместе с рекордом
          башни. Письмо снова откроется после Иерихона.
        </p>
        <form method="dialog">
          <button className="text-action" type="submit">
            Отмена
          </button>
          <button
            className="primary"
            type="button"
            onClick={() => {
              resetDialog.current?.close()
              restart()
              const firstStage = 'stage-' + route[0]
              history.replaceState(history.state, '', '#' + firstStage)
              requestAnimationFrame(() => {
                const card = document.getElementById(firstStage)
                card?.querySelector('button')?.focus({ preventScroll: true })
                card?.scrollIntoView({ block: 'start' })
              })
            }}
          >
            Сбросить результат
          </button>
        </form>
      </dialog>
      <main className="container" id="top">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <Starburst />
              Новый год · 2027
            </div>
            <h1>
              Навстречу
              <br />
              <em>чуду</em>
              <Starburst className="title-star" />
            </h1>
            <p>
              Пройди игры и два библейских квиза по порядку. После финального
              сигнала в Иерихоне откроется твоё новогоднее письмо.
            </p>
            <a
              className="primary"
              href={next ? (count ? '#stage-' + next : '#route') : '#letter'}
            >
              {count
                ? unlocked
                  ? 'К открытке'
                  : 'Продолжить путь'
                : 'Начать путь'}
              <ArrowRight />
            </a>
          </div>
          <img
            className="hero-art"
            src={art('winter-night')}
            alt="Золотая звезда над заснеженными холмами и домами с тёплыми окнами"
            fetchPriority="high"
          />
        </section>
        <section
          id="route"
          aria-labelledby="route-title"
          className="route-section"
        >
          <div className="section-heading">
            <div>
              <h2 id="route-title">Твой маршрут</h2>
            </div>
            <span className="route-count">
              {Object.keys(games).length} игр <i />{' '}
              {Object.keys(quizzes).length} квиза
            </span>
          </div>
          <div className="route-grid">
            {route.map((id, i) => {
              const question = isQuiz(id)
              const data = question ? quizzes[id] : games[id]
              const done = i < count
              const locked = i > count
              const state = done ? 'done' : locked ? 'locked' : 'current'
              const previous = route[i - 1]
              const previousTitle =
                locked &&
                (isQuiz(previous)
                  ? quizzes[previous].title
                  : games[previous].title)
              return (
                <article
                  key={id}
                  id={'stage-' + id}
                  className={'chapter chapter-' + id}
                  data-state={state}
                  aria-current={id === next ? 'step' : undefined}
                >
                  <div className="chapter-art">
                    {question ? (
                      <QuizArt second={id === 'quiz-noah'} />
                    ) : (
                      <img src={art(games[id].image)} alt="" loading="lazy" />
                    )}
                    <span className="chapter-no" aria-label={'Этап ' + (i + 1)}>
                      0{i + 1}
                    </span>
                    {done && (
                      <span className="finished">
                        <Check />
                        Пройдено
                      </span>
                    )}
                    {id === next && (
                      <span className="stage-current">
                        <Star />
                        Твой ход
                      </span>
                    )}
                  </div>
                  {question && !locked && quiz === id ? (
                    <Quiz
                      id={id}
                      nextStageId={route[i + 1]}
                      onExit={() => setQuiz(null)}
                      complete={() => complete(id)}
                    />
                  ) : (
                    <div className="chapter-copy">
                      <div className="chapter-kind">
                        {question ? <BookOpen /> : <Gamepad2 />}
                        {question ? 'Квиз' : 'Игра'}
                        <i />
                        {question
                          ? `Вопросов: ${quizzes[id].questions.length}`
                          : games[id].kind}
                      </div>
                      <h3>{data.title}</h3>
                      <p>{data.intro}</p>
                      {question && (
                        <p className="quiz-rule">
                          Для зачёта —{' '}
                          {requiredCorrect(quizzes[id].questions.length)} из{' '}
                          {quizzes[id].questions.length}.
                        </p>
                      )}
                      <button
                        className="card-action"
                        disabled={locked}
                        onClick={() => (question ? setQuiz(id) : setActive(id))}
                      >
                        {locked ? (
                          <>
                            <LockKeyhole />
                            Сначала «{previousTitle}»
                          </>
                        ) : (
                          <>
                            {done
                              ? 'Пройти ещё раз'
                              : question
                                ? 'Ответить'
                                : 'Играть'}
                            <ArrowRight />
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
            <article
              className={'letter-card' + (unlocked ? ' unlocked' : '')}
              id="letter"
            >
              <div className="envelope-icon">
                <Mail />
                <Starburst />
              </div>
              <span className="eyebrow">Финал путешествия</span>
              <h3>Письмо для тебя</h3>
              {unlocked ? (
                <button
                  className="primary"
                  aria-expanded={opened}
                  onClick={() => setOpened(!opened)}
                >
                  {opened ? 'Свернуть письмо' : 'Открыть письмо'}
                  <ArrowDown />
                </button>
              ) : (
                <>
                  <p>Конверт откроется, когда ты пройдёшь весь маршрут.</p>
                  <span className="letter-status">
                    <LockKeyhole />
                    Пройдено {count} из {route.length}
                  </span>
                </>
              )}
            </article>
          </div>
          {unlocked && opened && (
            <section
              ref={(node) => {
                node?.scrollIntoView({ block: 'nearest' })
              }}
              className="letter-open"
              tabIndex={-1}
              aria-label="Новогоднее письмо"
            >
              <Sparkles />
              <Suspense fallback={<p>Открываем конверт…</p>}>
                <Letter />
              </Suspense>
            </section>
          )}
        </section>
      </main>
      <footer className="container footer">
        <a className="brand" href="#top">
          <Starburst />
          Светлый путь
        </a>
        <span>С любовью к друзьям · 2027</span>
      </footer>
      {active && route.indexOf(active) <= count && (
        <GameDialog
          game={active}
          onClose={closeGame}
          onOpenLetter={() => {
            if (!unlocked) return
            advanced.current = false
            setActive(null)
            setOpened(true)
            requestAnimationFrame(() =>
              document.querySelector<HTMLElement>('.letter-open')?.focus(),
            )
          }}
          onResult={(outcome) => {
            if (outcome === 'won' && active === next) {
              advanced.current = true
              complete(active)
            }
          }}
        />
      )}
    </>
  )
}
