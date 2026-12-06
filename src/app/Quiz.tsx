import { useState } from 'react'
import { ArrowRight, Check, RotateCcw, X } from 'lucide-react'
import { quizzes, requiredCorrect, type QuizId } from '../content/journey'

type QuizProps = {
  id: QuizId
  nextStageId: string
  complete: () => void
  onExit: () => void
}

export function Quiz({ id, nextStageId, complete, onExit }: QuizProps) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const { questions } = quizzes[id]
  const total = questions.length
  const minimum = requiredCorrect(total)
  const question = questions[index]
  const selected = answers[index]
  const answered = selected !== undefined
  const score = answers.filter(
    (choice, i) => choice === questions[i].correct,
  ).length
  const finished = answers.length === total

  function choose(choice: number) {
    if (answered) return
    setAnswers([...answers, choice])
    if (
      index === total - 1 &&
      score + Number(choice === question.correct) >= minimum
    )
      complete()
  }

  function restart() {
    setAnswers([])
    setIndex(0)
  }

  return (
    <div className="quiz-body">
      <div className="quiz-top">
        <span>
          {finished ? 'Итог квиза' : `Вопрос ${index + 1} из ${total}`}
        </span>
        <button className="text-action" onClick={onExit}>
          Свернуть
        </button>
      </div>
      <progress
        className="quiz-progress"
        aria-label="Отвечено вопросов"
        value={answers.length}
        max={total}
      />
      {finished ? (
        <>
          <div role="status" className="quiz-score">
            <h3>{score >= minimum ? 'Квиз пройден!' : 'Попробуем ещё раз?'}</h3>
            <p>
              Верно{' '}
              <strong>
                {score} из {total}
              </strong>{' '}
              ({Math.round((score / total) * 100)}%).
            </p>
            {score < minimum && (
              <p>
                Для зачёта нужно хотя бы {minimum} из {total}.
              </p>
            )}
          </div>
          <p className="quiz-note">
            <strong>
              Последний ответ{' '}
              {selected === question.correct ? 'верный' : 'неверный'}.
            </strong>{' '}
            {question.note}
          </p>
          {score >= minimum ? (
            <a
              className="card-action"
              href={'#stage-' + nextStageId}
              onClick={onExit}
            >
              К следующей игре <ArrowRight />
            </a>
          ) : (
            <button className="card-action" onClick={restart}>
              Пройти квиз заново <RotateCcw />
            </button>
          )}
        </>
      ) : (
        <>
          <h3>{question.text}</h3>
          <div className="choices">
            {question.choices.map((choice, i) => {
              const right = answered && i === question.correct
              const wrong = answered && i === selected && !right
              return (
                <button
                  key={choice}
                  disabled={answered}
                  data-answer={right ? 'correct' : wrong ? 'wrong' : undefined}
                  onClick={() => choose(i)}
                >
                  {choice}
                  {right && <Check aria-label="Верно" />}
                  {wrong && <X aria-label="Ошибка" />}
                </button>
              )
            })}
          </div>
          <div role="status">
            {answered && (
              <p className="quiz-note">
                <strong>
                  {selected === question.correct
                    ? 'Верно!'
                    : 'Верный ответ — ' +
                      question.choices[question.correct] +
                      '.'}
                </strong>{' '}
                {question.note}
              </p>
            )}
          </div>
          {answered && (
            <button className="card-action" onClick={() => setIndex(index + 1)}>
              Дальше <ArrowRight />
            </button>
          )}
        </>
      )}
    </div>
  )
}
