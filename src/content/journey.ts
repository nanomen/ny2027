export const games = {
  david: {
    title: 'Давид и Голиаф',
    kind: 'На меткость',
    intro:
      'Голиаф наклонился к Давиду и хохочет. У тебя пять камешков, чтобы попасть великану в лоб.',
    ref: '1 Цар. 17:40–50',
    image: 'david-valley',
    goal: 'Сначала выбери силу, затем угол. Попади Голиафу в лоб за пять бросков.',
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
    kind: 'В своём темпе',
    intro:
      'У дверей толпа, но четверо друзей нашли другой путь. Помоги им разобрать крышу и спустить носилки к Иисусу.',
    ref: 'Мк. 2:1–12',
    image: 'roof',
    goal: 'Нажимай на золотые плитки. Сними все девять и опусти носилки.',
  },
  babel: {
    title: 'Вавилонская башня',
    kind: 'На точность',
    intro: 'Уложи восемь этажей. Чем выше башня, тем сильнее ветер.',
    ref: 'Быт. 11:1–9',
    image: 'babel',
    goal: 'Сложи восемь этажей по ширине и глубине. Затем можно строить на рекорд.',
  },
  eutychus: {
    title: 'Лови Евтиха!',
    kind: 'На реакцию',
    intro:
      'Четыре окна, один сонный Евтих и ловец с плащом. Из какого окна он полетит теперь?',
    ref: 'Деян. 20:7–12',
    image: 'eutychus',
    goal: 'Подставь плащ под нужное окно восемь раз. Третий промах завершает попытку.',
  },
  jericho: {
    title: 'Иерихон, держись!',
    kind: 'Бонусный финал',
    intro:
      'Отбивай шар краем платформы, лови бонусы и заряжай трубу. Сколько стен Иерихона устоит?',
    ref: 'Нав. 6:15–20',
    image: 'jericho',
    goal: 'Заверши один раунд с любым результатом, чтобы открыть письмо.',
  },
} as const
export type GameId = keyof typeof games
export type QuizId = 'quiz-david' | 'quiz-noah'
export type StageId = GameId | QuizId
const mainRoute = [
  'david',
  'quiz-david',
  'noah',
  'quiz-noah',
  'roof',
  'babel',
  'eutychus',
] as const satisfies readonly Exclude<StageId, 'jericho'>[]
export const route = [...mainRoute, 'jericho'] as const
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
    title: 'По следам Давида',
    intro:
      'От пастушеского стада до встречи с великаном. Что произошло в долине дуба?',
    questions: [
      {
        text: 'Что отец попросил Давида отнести тысяченачальнику?',
        choices: ['Десять сыров', 'Кувшин мёда', 'Корзину фиников'],
        correct: 0,
        note: 'Тысяченачальнику предназначались сыры, а братьям — хлеб и сушёное зерно. 1 Цар. 17:17–18.',
      },
      {
        text: 'О каких зверях Давид рассказал Саулу, вспоминая, как защищал стадо?',
        choices: ['О волке и лисице', 'О барсе и шакале', 'О льве и медведе'],
        correct: 2,
        note: 'Давид рассказал, как спасал овец от льва и медведя. 1 Цар. 17:34–37.',
      },
      {
        text: 'Где Давид выбрал пять гладких камней?',
        choices: ['У городских ворот', 'В ручье', 'На вершине холма'],
        correct: 1,
        note: 'Давид выбрал камни в ручье и положил их в пастушескую сумку. 1 Цар. 17:40.',
      },
    ],
  },
  'quiz-noah': {
    title: 'Вести с ковчега',
    intro:
      'Как был устроен ковчег и по каким знакам Ной узнал, что вода уходит?',
    questions: [
      {
        text: 'Сколько ярусов предусматривалось внутри ковчега?',
        choices: ['Два', 'Четыре', 'Три'],
        correct: 2,
        note: 'В ковчеге были нижнее, второе и третье жилища. Быт. 6:16.',
      },
      {
        text: 'Что принёс голубь, вернувшись вечером к Ною?',
        choices: ['Колос пшеницы', 'Свежий масличный лист', 'Веточку кедра'],
        correct: 1,
        note: 'По масличному листу Ной узнал, что вода сошла с земли. Быт. 8:10–11.',
      },
      {
        text: 'Что Бог назвал знамением завета после потопа?',
        choices: [
          'Радугу в облаке',
          'Звезду над ковчегом',
          'Свет на вершине горы',
        ],
        correct: 0,
        note: 'Радуга стала знаком завета между Богом и землёй. Быт. 9:12–13.',
      },
    ],
  },
}

export function completedStageCount(finished: readonly StageId[]) {
  const firstMissing = route.findIndex((id) => !finished.includes(id))
  return firstMissing === -1 ? route.length : firstMissing
}

export function requiredCorrect(questionCount: number) {
  return Math.floor((questionCount * 3) / 5) + 1
}
