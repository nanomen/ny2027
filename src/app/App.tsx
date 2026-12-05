import { lazy, Suspense, useState } from 'react'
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
  Sparkles,
  Star,
} from 'lucide-react'
import {
  art,
  games,
  isQuiz,
  quizzes,
  route,
  type GameId,
  type QuizId,
} from '../content/journey'
import { GameDialog } from './GameDialog'
import { Quiz } from './Quiz'
import { useJourney } from './useJourney'
const Letter = lazy(() => import('../content/Letter'))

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
  const { finished, complete, unlocked } = useJourney()
  const [active, setActive] = useState<GameId | null>(null)
  const [quiz, setQuiz] = useState<QuizId | null>(null)
  const [opened, setOpened] = useState(false)
  const next = route.find((id) => !finished.includes(id))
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
          <span
            className="header-progress"
            aria-label={'Пройдено ' + finished.length + ' из 5'}
          >
            <Star /> {finished.length} из 5
          </span>
        </div>
      </header>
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
              Выиграй три библейские игры и пройди два квиза. Тогда откроется
              твоё новогоднее письмо.
            </p>
            <a
              className="primary"
              href={
                next
                  ? finished.length
                    ? '#stage-' + next
                    : '#route'
                  : '#letter'
              }
            >
              {finished.length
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
              3 игры <i /> 2 квиза
            </span>
          </div>
          <div className="route-grid">
            {route.map((id, i) => {
              const question = isQuiz(id)
              const data = question ? quizzes[id] : games[id]
              const done = finished.includes(id)
              return (
                <article
                  key={id}
                  id={'stage-' + id}
                  className={'chapter chapter-' + id}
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
                  </div>
                  {question && quiz === id ? (
                    <Quiz
                      id={id}
                      onExit={() => setQuiz(null)}
                      complete={() => complete(id)}
                    />
                  ) : (
                    <div className="chapter-copy">
                      <div className="chapter-kind">
                        {question ? <BookOpen /> : <Gamepad2 />}
                        {question ? 'Квиз' : 'Игра'}
                        <i />
                        {question ? '2 вопроса' : games[id].kind}
                      </div>
                      <h3>{data.title}</h3>
                      <p>{data.intro}</p>
                      <button
                        className="card-action"
                        onClick={() => (question ? setQuiz(id) : setActive(id))}
                      >
                        {done
                          ? 'Пройти ещё раз'
                          : question
                            ? 'Ответить'
                            : 'Играть'}
                        <ArrowRight />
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
                  <p>
                    Конверт откроется, когда ты пройдёшь все пять остановок.
                  </p>
                  <span className="letter-status">
                    <LockKeyhole />
                    Пройдено {finished.length} из 5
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
      {active && (
        <GameDialog
          game={active}
          onClose={() => setActive(null)}
          onResult={(outcome) => {
            if (outcome === 'won') complete(active)
          }}
        />
      )}
    </>
  )
}
