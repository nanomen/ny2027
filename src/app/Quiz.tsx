import { useState } from 'react'
import { ArrowRight, Check, RotateCcw } from 'lucide-react'
import { quizzes, type QuizId } from '../content/journey'
export function Quiz({
  id,
  complete,
  onExit,
}: {
  id: QuizId
  complete: () => void
  onExit: () => void
}) {
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const data = quizzes[id].questions
  const question = data[index]
  const correct = answer === question.correct
  return (
    <div className="quiz-body">
      <div className="quiz-top">
        <span>
          Вопрос {index + 1} из {data.length}
        </span>
        <button className="text-action" onClick={onExit}>
          Свернуть
        </button>
      </div>
      <h3>{question.text}</h3>
      <div className="choices">
        {question.choices.map((choice, i) => (
          <button
            key={choice}
            disabled={answer !== null}
            data-answer={
              answer === i ? (correct ? 'correct' : 'wrong') : undefined
            }
            onClick={() => setAnswer(i)}
          >
            {choice}
            {answer === i && correct && <Check />}
          </button>
        ))}
      </div>
      <div role="status">
        {answer !== null && (
          <p className="quiz-note">
            {correct ? question.note : 'Пока мимо. Можно выбрать другой ответ.'}
          </p>
        )}
      </div>
      {answer !== null && (
        <button
          className="card-action"
          onClick={() => {
            if (correct && index === data.length - 1) {
              complete()
              onExit()
            } else {
              if (correct) setIndex(index + 1)
              setAnswer(null)
            }
          }}
        >
          {correct
            ? index === data.length - 1
              ? 'Завершить квиз'
              : 'Дальше'
            : 'Попробовать ещё'}
          {correct ? <ArrowRight /> : <RotateCcw />}
        </button>
      )}
    </div>
  )
}
