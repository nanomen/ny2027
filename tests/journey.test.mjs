import test from 'node:test'
import assert from 'node:assert/strict'
import {
  completedStageCount,
  quizzes,
  requiredCorrect,
  route,
} from '../src/content/journey.ts'

test('Only the consecutive completed stages unlock the rest of the route', () => {
  for (let i = 0; i <= route.length; i++) {
    assert.equal(completedStageCount(route.slice(0, i)), i)
  }
  assert.equal(completedStageCount(['roof', 'noah']), 0)
  assert.equal(completedStageCount(['david', 'noah']), 1)
  assert.equal(completedStageCount(['noah', 'quiz-david', 'david']), 3)
})

test('A quiz requires strictly more than 60 percent of the entire block', () => {
  for (const total of [2, 3, 5, 8, 10, 15, 20]) {
    for (let correct = 0; correct <= total; correct++) {
      assert.equal(correct >= requiredCorrect(total), correct / total > 0.6)
    }
  }
})

for (const [id, quiz] of Object.entries(quizzes)) {
  test(
    id + ' has distinct questions, valid answers and a two-answer pass mark',
    () => {
      assert.equal(quiz.questions.length, 3)
      assert.equal(requiredCorrect(quiz.questions.length), 2)
      assert.equal(
        new Set(quiz.questions.map((q) => q.text)).size,
        quiz.questions.length,
      )
      for (const q of quiz.questions) {
        assert.ok(q.choices[q.correct])
        assert.equal(new Set(q.choices).size, q.choices.length)
      }
    },
  )
}
