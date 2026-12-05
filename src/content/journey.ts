export const games = {
  david: {
    title: 'Давид и Голиаф',
    kind: 'На меткость',
    intro: 'Пять камешков и один великан. Поймай нужный момент для броска.',
    ref: '1 Цар. 17:40–50',
    image: 'david',
    goal: 'Нажми «Бросить», когда метка окажется в золотой зоне.',
  },
  noah: {
    title: 'Пара для ковчега',
    kind: 'На память',
    intro:
      'На палубе переполох. Найди каждому зверю пару и собери всех на борт.',
    ref: 'Быт. 6:19–20',
    image: 'noah',
    goal: 'Открывай по две карточки. Найди шесть пар за 18 ходов.',
  },
  roof: {
    title: 'Снимите крышу!',
    kind: 'Головоломка',
    intro:
      'Друзья уже наверху. Раздвинь плитки, чтобы освободить проём для носилок.',
    ref: 'Мк. 2:1–12',
    image: 'roof',
    goal: 'Освободи две золотые клетки. Выбери плитку и нажми стрелку или сдвинь её пальцем.',
  },
} as const
export type GameId = keyof typeof games
export type QuizId = 'quiz-david' | 'quiz-noah'
export type StageId = GameId | QuizId
export const route = [
  'david',
  'quiz-david',
  'noah',
  'quiz-noah',
  'roof',
] as const satisfies readonly StageId[]
export function isQuiz(id: StageId): id is QuizId {
  return id === 'quiz-david' || id === 'quiz-noah'
}
export type Question = {
  text: string
  choices: string[]
  correct: number
  note: string
}
type Quiz = { title: string; intro: string; questions: Question[] }
export const quizzes: Record<QuizId, Quiz> = {
  'quiz-david': {
    title: 'А это точно было?',
    intro: 'Две неожиданные детали из истории Давида. Вспомнишь обе?',
    questions: [
      {
        text: 'Что отец попросил Давида отнести тысяченачальнику?',
        choices: ['Десять сыров', 'Кувшин мёда', 'Связку сандалий'],
        correct: 0,
        note: 'Именно десять сыров. А братьям достались хлеб и жареное зерно. 1 Цар. 17:17–18.',
      },
      {
        text: 'Где Давид нашёл пять гладких камней?',
        choices: ['На крыше дома', 'В ручье', 'У городских ворот'],
        correct: 1,
        note: 'Давид выбрал их в ручье и положил в пастушескую сумку. 1 Цар. 17:40.',
      },
    ],
  },
  'quiz-noah': {
    title: 'Вести с ковчега',
    intro: 'Кто первым вылетел на разведку и что принесла голубка?',
    questions: [
      {
        text: 'Какую птицу Ной выпустил из ковчега первой?',
        choices: ['Голубку', 'Ласточку', 'Ворона'],
        correct: 2,
        note: 'Сначала вылетел ворон, а следом Ной отправил голубя. Быт. 8:7–8.',
      },
      {
        text: 'Что оказалось в клюве у вернувшейся голубки?',
        choices: ['Зёрнышко', 'Свежий масличный лист', 'Ниточка паруса'],
        correct: 1,
        note: 'По масличному листу Ной понял, что вода сошла с земли. Быт. 8:11.',
      },
    ],
  },
}
const artFiles = import.meta.glob<string>('../assets/*.webp', {
  import: 'default',
  eager: true,
})
export const art = (name: string) => artFiles['../assets/' + name + '.webp']
